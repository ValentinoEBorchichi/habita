using Habita.API.Data;
using Habita.API.DTOs.Alerts;
using Habita.API.Infrastructure;
using Habita.API.Models;
using Habita.API.Models.Enums;
using Microsoft.EntityFrameworkCore;

namespace Habita.API.Services;

/// <summary>
/// Alert domain logic (agt.md §11): create, query (incl. nearby filter), validate with
/// automatic status thresholds (§7), authority status changes, and follows. Reputation
/// events are delegated to <see cref="IReputationService"/>. Read-side methods live in
/// the AlertService.Queries partial.
/// </summary>
public partial class AlertService : IAlertService
{
    // Automatic transition thresholds (agt.md §7).
    private const int VerifyThreshold = 3;        // ≥3 confirmations → Verified
    private const int FalseRejectThreshold = 2;   // ≥2 rejects (and <1 confirm) → False

    private readonly AppDbContext _db;
    private readonly IReputationService _reputation;
    private readonly IAlertRealtimeNotifier _realtime;
    private readonly ITextSanitizer _sanitizer;

    public AlertService(
        AppDbContext db, IReputationService reputation, IAlertRealtimeNotifier realtime,
        ITextSanitizer sanitizer)
    {
        _db = db;
        _reputation = reputation;
        _realtime = realtime;
        _sanitizer = sanitizer;
    }

    public async Task<AlertDetailDto> CreateAsync(
        CreateAlertRequest request, string? reporterId, string? anonymousReporterId,
        CancellationToken ct = default)
    {
        var category = await _db.FaunaCategories.FirstOrDefaultAsync(c => c.Id == request.CategoryId, ct);
        if (category is null || !category.IsActive)
            throw AppException.BadRequest("La categoría no existe o no está activa.");

        if (request.OrganizationId is int orgId &&
            !await _db.Organizations.AnyAsync(o => o.Id == orgId && o.IsActive, ct))
            throw AppException.BadRequest("El organismo indicado no existe o no está activo.");

        var now = DateTime.UtcNow;
        var alert = new Alert
        {
            Id = Guid.NewGuid(),
            ReporterId = reporterId, // null for guest reporters
            AnonymousReporterId = anonymousReporterId, // guest token subject (null for registered)
            CategoryId = request.CategoryId,
            OrganizationId = request.OrganizationId,
            Priority = request.Priority,
            Status = AlertStatus.Pending,
            Latitude = request.Latitude,
            Longitude = request.Longitude,
            // Free-text from the user → strip any HTML/markup before persisting (stored XSS, OWASP).
            Address = _sanitizer.Clean(request.Address) ?? string.Empty,
            Description = _sanitizer.Clean(request.Description),
            PhotoUrl = request.PhotoUrl,
            CreatedAt = now,
            UpdatedAt = now,
        };

        // Master-detail write in one explicit transaction (agt.md §15 · rúbrica 4.3): the Alert
        // (cabecera) and its initial status-log (detalle) commit together or not at all — an alert
        // must never persist without its "creada" history entry. If either insert fails, the whole
        // operation rolls back.
        await using var tx = await _db.Database.BeginTransactionAsync(ct);
        _db.Alerts.Add(alert);
        await _db.SaveChangesAsync(ct);
        await AddInitialStatusLogAsync(alert, ct);
        await tx.CommitAsync(ct);

        // Push only High-priority reports to the map in real time (urgent only, no noise §12);
        // Medium/Low surface on the next TanStack Query refetch. The list item is per-user-neutral.
        if (alert.Priority == Priority.High)
        {
            alert.Category = category; // loaded above; ToListItem reads Category.Name/IconKey
            var listItem = AlertMapper.ToListItem(alert, callerId: string.Empty, isFollowing: false, distanceMeters: null);
            await _realtime.NewAlertNearbyAsync(alert, listItem, ct);
        }

        // The creator is the reporter (registered) or the guest; never an authority here.
        return (await GetByIdAsync(
            alert.Id, reporterId ?? anonymousReporterId ?? string.Empty, callerIsAuthority: false, ct))!;
    }

    /// <summary>
    /// Writes the initial "creada" status-log (Pending, no authority — creation is not an authority
    /// action, and reporters may be guests without a Users row) for a just-inserted alert, inside
    /// <see cref="CreateAsync"/>'s transaction. Marked <c>virtual</c> purely as a test seam: a
    /// rollback test overrides it to force a mid-transaction failure (see AlertServiceTests).
    /// </summary>
    protected virtual async Task AddInitialStatusLogAsync(Alert alert, CancellationToken ct)
    {
        _db.AlertStatusLogs.Add(new AlertStatusLog
        {
            Id = Guid.NewGuid(),
            AlertId = alert.Id,
            AuthorityId = null,
            NewStatus = AlertStatus.Pending,
            InternalNote = "Alerta creada.",
            CreatedAt = alert.CreatedAt,
        });
        await _db.SaveChangesAsync(ct);
    }

    public async Task<AlertDetailDto> ValidateAsync(
        Guid id, ValidateAlertRequest request, string citizenId, CancellationToken ct = default)
    {
        var alert = await _db.Alerts.FirstOrDefaultAsync(a => a.Id == id, ct)
            ?? throw AppException.NotFound("La alerta no existe.");

        // Nobody can validate their own report (reputation integrity, §7): a reporter could
        // otherwise self-confirm to farm points or self-reject. Covers both the registered
        // reporter (ReporterId) and the guest creator (AnonymousReporterId). 403, mirroring the
        // ownership guard in CancelAsync.
        if (alert.ReporterId == citizenId || alert.AnonymousReporterId == citizenId)
            throw AppException.Forbidden("No podés validar tu propio reporte.");

        // One validation per user (UNIQUE(AlertId, UserId)). Friendly pre-check; the unique
        // index is the authoritative guard (see the catch below).
        if (await _db.AlertValidations.AnyAsync(v => v.AlertId == id && v.UserId == citizenId, ct))
            throw AppException.Conflict("Ya validaste esta alerta.");

        _db.AlertValidations.Add(new AlertValidation
        {
            Id = Guid.NewGuid(),
            AlertId = id,
            UserId = citizenId,
            Vote = request.Vote,
            CreatedAt = DateTime.UtcNow,
        });

        try
        {
            await _db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            // Lost the race against the UNIQUE(AlertId, UserId) index.
            throw AppException.Conflict("Ya validaste esta alerta.");
        }

        // Recompute counts and evaluate the automatic transition (only from Pending).
        alert.ConfirmationsCount = await _db.AlertValidations
            .CountAsync(v => v.AlertId == id && v.Vote == ValidationVote.Confirm, ct);
        alert.FalseCount = await _db.AlertValidations
            .CountAsync(v => v.AlertId == id && v.Vote == ValidationVote.Reject, ct);
        alert.UpdatedAt = DateTime.UtcNow;

        var becameVerified = false;
        var becameFalse = false;
        if (alert.Status == AlertStatus.Pending)
        {
            if (alert.ConfirmationsCount >= VerifyThreshold)
            {
                alert.Status = AlertStatus.Verified;
                becameVerified = true;
            }
            else if (alert.FalseCount >= FalseRejectThreshold && alert.ConfirmationsCount < 1)
            {
                alert.Status = AlertStatus.False;
                becameFalse = true;
            }
        }

        await _db.SaveChangesAsync(ct); // persist counts/status regardless of reputation no-ops

        // Reputation: validator always; reporter on the auto-transition.
        await _reputation.AwardValidationCastAsync(citizenId, ct);
        if (becameVerified)
            await _reputation.AwardAlertVerifiedAsync(alert.ReporterId, ct);
        else if (becameFalse)
            await _reputation.PenalizeAlertFalseByCommunityAsync(alert.ReporterId, ct);

        // Confirmations always change; the status only on an automatic transition. Detail viewers
        // get the count update; a transition also reaches the map (Verified shown / False removed).
        await _realtime.ConfirmationsUpdatedAsync(alert, ct);
        if (becameVerified || becameFalse)
            await _realtime.StatusChangedAsync(alert, ct);

        return (await GetByIdAsync(id, citizenId, callerIsAuthority: false, ct))!;
    }

    public async Task<AlertDetailDto> ChangeStatusAsync(
        Guid id, ChangeStatusRequest request, string authorityId, CancellationToken ct = default)
    {
        var alert = await _db.Alerts.FirstOrDefaultAsync(a => a.Id == id, ct)
            ?? throw AppException.NotFound("La alerta no existe.");

        if (alert.Status is AlertStatus.Resolved or AlertStatus.False)
            throw AppException.Conflict("La alerta ya está cerrada (resuelta o falsa) y no puede cambiar de estado.");

        var previous = alert.Status;
        alert.Status = request.Status;
        alert.UpdatedAt = DateTime.UtcNow;

        _db.AlertStatusLogs.Add(new AlertStatusLog
        {
            Id = Guid.NewGuid(),
            AlertId = id,
            AuthorityId = authorityId,
            NewStatus = request.Status,
            InternalNote = _sanitizer.Clean(request.InternalNote),
            CreatedAt = DateTime.UtcNow,
        });
        await _db.SaveChangesAsync(ct);

        // Reputation on first entry into the new state.
        if (request.Status != previous)
        {
            switch (request.Status)
            {
                case AlertStatus.Resolved:
                    await _reputation.AwardAlertResolvedAsync(alert.ReporterId, ct);
                    break;
                case AlertStatus.False:
                    await _reputation.PenalizeAlertFalseByAuthorityAsync(alert.ReporterId, ct);
                    break;
                case AlertStatus.Verified:
                    await _reputation.AwardAlertVerifiedAsync(alert.ReporterId, ct);
                    break;
            }
        }

        // KEY use case (§15): the citizen viewing this alert's detail sees the change live.
        await _realtime.StatusChangedAsync(alert, ct);

        return (await GetByIdAsync(id, authorityId, callerIsAuthority: true, ct))!;
    }

    public async Task FollowAsync(Guid id, string citizenId, CancellationToken ct = default)
    {
        if (!await _db.Alerts.AnyAsync(a => a.Id == id, ct))
            throw AppException.NotFound("La alerta no existe.");

        if (await IsFollowingAsync(id, citizenId, ct))
            return; // idempotent

        _db.AlertFollows.Add(new AlertFollow
        {
            Id = Guid.NewGuid(),
            AlertId = id,
            UserId = citizenId,
            CreatedAt = DateTime.UtcNow,
        });
        try
        {
            await _db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            // Already following (raced the UNIQUE index) — treat as success.
        }
    }

    public async Task UnfollowAsync(Guid id, string citizenId, CancellationToken ct = default)
    {
        var follow = await _db.AlertFollows
            .FirstOrDefaultAsync(f => f.AlertId == id && f.UserId == citizenId, ct);
        if (follow is null)
            return; // idempotent

        _db.AlertFollows.Remove(follow);
        await _db.SaveChangesAsync(ct);
    }

    public async Task CancelAsync(
        Guid id, string callerId, bool callerIsAuthority, CancellationToken ct = default)
    {
        // Already-cancelled alerts read as gone (404), matching the read-side filtering.
        var alert = await _db.Alerts.FirstOrDefaultAsync(
            a => a.Id == id && a.Status != AlertStatus.Cancelled, ct)
            ?? throw AppException.NotFound("La alerta no existe.");

        var isOwner = !string.IsNullOrEmpty(callerId) &&
            (alert.ReporterId == callerId || alert.AnonymousReporterId == callerId);
        if (!callerIsAuthority && !isOwner)
            throw AppException.Forbidden("No podés eliminar esta alerta.");

        // Only an untouched Pending alert (nobody validated it yet) can be cancelled.
        if (alert.Status != AlertStatus.Pending || alert.ConfirmationsCount > 0 || alert.FalseCount > 0)
            throw AppException.Conflict("Esta alerta ya no se puede eliminar porque tiene actividad.");

        alert.Status = AlertStatus.Cancelled;
        alert.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);

        // Cancelled reads as gone everywhere → tell the map/detail so the marker disappears live.
        await _realtime.StatusChangedAsync(alert, ct);
    }
}
