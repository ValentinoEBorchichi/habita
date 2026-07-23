using Habita.API.Data;
using Habita.API.DTOs.Alerts;
using Habita.API.Infrastructure;
using Habita.API.Models;
using Habita.API.Models.Enums;
using Microsoft.EntityFrameworkCore;

namespace Habita.API.Services;

// Lógica de dominio de las alertas: crear, consultar, validar con umbrales automáticos,
// cambios de estado de la autoridad y seguimientos. La reputación se delega en
// IReputationService. Los métodos de lectura están en la parcial AlertService.Queries.
public partial class AlertService : IAlertService
{
    // Umbrales de transición automática.
    private const int VerifyThreshold = 3;        // ≥3 confirmaciones → Verificada
    private const int FalseRejectThreshold = 2;   // ≥2 rechazos (y <1 confirmación) → Falsa

    private readonly AppDbContext _db;
    private readonly IReputationService _reputation;
    private readonly IAlertRealtimeNotifier _realtime;
    private readonly INotificationService _notifications;
    private readonly ITextSanitizer _sanitizer;

    public AlertService(
        AppDbContext db, IReputationService reputation, IAlertRealtimeNotifier realtime,
        INotificationService notifications, ITextSanitizer sanitizer)
    {
        _db = db;
        _reputation = reputation;
        _realtime = realtime;
        _notifications = notifications;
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
            ReporterId = reporterId, // null para reportantes invitados
            AnonymousReporterId = anonymousReporterId, // sujeto del token invitado (null si registrado)
            CategoryId = request.CategoryId,
            OrganizationId = request.OrganizationId,
            Priority = request.Priority,
            Status = AlertStatus.Pending,
            Latitude = request.Latitude,
            Longitude = request.Longitude,
            // Texto libre del usuario: se limpia el HTML antes de guardar (XSS almacenado).
            Address = _sanitizer.Clean(request.Address) ?? string.Empty,
            Description = _sanitizer.Clean(request.Description),
            PhotoUrl = request.PhotoUrl,
            CreatedAt = now,
            UpdatedAt = now,
        };

        // Escritura cabecera-detalle en una transacción: la alerta y su primer registro de
        // estado se guardan juntos o no se guarda nada. Si algo falla, se revierte todo.
        await using var tx = await _db.Database.BeginTransactionAsync(ct);
        _db.Alerts.Add(alert);
        await _db.SaveChangesAsync(ct);
        await AddInitialStatusLogAsync(alert, ct);
        await tx.CommitAsync(ct);

        // Solo las alertas de prioridad alta se empujan al mapa en tiempo real; las de prioridad
        // media/baja aparecen en la próxima recarga.
        if (alert.Priority == Priority.High)
        {
            alert.Category = category; // ya cargada arriba; ToListItem lee Category.Name/IconKey
            var listItem = AlertMapper.ToListItem(alert, callerId: string.Empty, isFollowing: false, distanceMeters: null);
            await _realtime.NewAlertNearbyAsync(alert, listItem, ct);
            await _notifications.NotifyAuthoritiesOfHighPriorityAlertAsync(alert, ct);
        }

        // El creador es el reportante (registrado) o el invitado; nunca una autoridad acá.
        return (await GetByIdAsync(
            alert.Id, reporterId ?? anonymousReporterId ?? string.Empty, callerIsAuthority: false, ct))!;
    }

    // Escribe el primer registro de estado ("creada", Pending, sin autoridad) de una alerta
    // recién insertada, dentro de la transacción de CreateAsync. Es virtual solo como punto de
    // extensión para los tests: uno de rollback lo sobreescribe para forzar una falla.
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

        // Nadie puede validar su propio reporte (integridad de la reputación): si no, podría
        // autoconfirmarse para sumar puntos. Cubre al reportante registrado y al invitado.
        if (alert.ReporterId == citizenId || alert.AnonymousReporterId == citizenId)
            throw AppException.Forbidden("No podés validar tu propio reporte.");

        // Una validación por usuario. Chequeo amable; el índice único es la garantía real.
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
            // Perdió la carrera contra el índice único.
            throw AppException.Conflict("Ya validaste esta alerta.");
        }

        // Recalcula los conteos y evalúa la transición automática (solo desde Pending).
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

        await _db.SaveChangesAsync(ct); // guarda conteos/estado sin importar la reputación

        // Reputación: siempre al validador; al reportante en la transición automática.
        await _reputation.AwardValidationCastAsync(citizenId, ct);
        if (becameVerified)
            await _reputation.AwardAlertVerifiedAsync(alert.ReporterId, ct);
        else if (becameFalse)
            await _reputation.PenalizeAlertFalseByCommunityAsync(alert.ReporterId, ct);

        // Las confirmaciones siempre cambian; el estado solo en una transición automática.
        await _realtime.ConfirmationsUpdatedAsync(alert, ct);
        if (becameVerified || becameFalse)
        {
            await _realtime.StatusChangedAsync(alert, ct);
            await _notifications.NotifyStatusChangedAsync(alert, ct);
        }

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

        // Reputación al entrar por primera vez al nuevo estado.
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

        // El ciudadano que está viendo el detalle de esta alerta ve el cambio en vivo.
        await _realtime.StatusChangedAsync(alert, ct);
        await _notifications.NotifyStatusChangedAsync(alert, ct);

        return (await GetByIdAsync(id, authorityId, callerIsAuthority: true, ct))!;
    }

    public async Task FollowAsync(Guid id, string citizenId, CancellationToken ct = default)
    {
        if (!await _db.Alerts.AnyAsync(a => a.Id == id, ct))
            throw AppException.NotFound("La alerta no existe.");

        if (await IsFollowingAsync(id, citizenId, ct))
            return; // idempotente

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
            // Ya lo seguía (perdió la carrera contra el índice único); se trata como éxito.
        }
    }

    public async Task UnfollowAsync(Guid id, string citizenId, CancellationToken ct = default)
    {
        var follow = await _db.AlertFollows
            .FirstOrDefaultAsync(f => f.AlertId == id && f.UserId == citizenId, ct);
        if (follow is null)
            return; // idempotente

        _db.AlertFollows.Remove(follow);
        await _db.SaveChangesAsync(ct);
    }

    public async Task CancelAsync(
        Guid id, string callerId, bool callerIsAuthority, CancellationToken ct = default)
    {
        // Las alertas ya canceladas se ven como inexistentes (404), igual que en las lecturas.
        var alert = await _db.Alerts.FirstOrDefaultAsync(
            a => a.Id == id && a.Status != AlertStatus.Cancelled, ct)
            ?? throw AppException.NotFound("La alerta no existe.");

        var isOwner = !string.IsNullOrEmpty(callerId) &&
            (alert.ReporterId == callerId || alert.AnonymousReporterId == callerId);
        if (!callerIsAuthority && !isOwner)
            throw AppException.Forbidden("No podés eliminar esta alerta.");

        // Solo se puede cancelar una alerta Pending sin actividad (nadie la validó todavía).
        if (alert.Status != AlertStatus.Pending || alert.ConfirmationsCount > 0 || alert.FalseCount > 0)
            throw AppException.Conflict("Esta alerta ya no se puede eliminar porque tiene actividad.");

        alert.Status = AlertStatus.Cancelled;
        alert.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);

        // Cancelada se ve como inexistente: se avisa al mapa/detalle para que el marcador desaparezca.
        await _realtime.StatusChangedAsync(alert, ct);
    }
}
