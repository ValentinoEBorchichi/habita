using Habita.API.Data;
using Habita.API.DTOs.Reports;
using Habita.API.Infrastructure;
using Habita.API.Models;
using Habita.API.Models.Enums;
using Microsoft.EntityFrameworkCore;

namespace Habita.API.Services;

// Lógica de dominio de las alertas: crear, consultar, validar con umbrales automáticos,
// cambios de estado de la autoridad y seguimientos. La reputación se delega en
// IReputationService. Los métodos de lectura están en la parcial ReportService.Queries.
public partial class ReportService : IReportService
{
    // Umbrales de transición automática.
    private const int VerifyThreshold = 3;        // ≥3 confirmaciones → Verificada
    private const int FalseRejectThreshold = 2;   // ≥2 rechazos (y <1 confirmación) → Falsa

    private readonly AppDbContext _db;
    private readonly IReputationService _reputation;
    private readonly IReportRealtimeNotifier _realtime;
    private readonly INotificationService _notifications;
    private readonly ITextSanitizer _sanitizer;

    public ReportService(
        AppDbContext db, IReputationService reputation, IReportRealtimeNotifier realtime,
        INotificationService notifications, ITextSanitizer sanitizer)
    {
        _db = db;
        _reputation = reputation;
        _realtime = realtime;
        _notifications = notifications;
        _sanitizer = sanitizer;
    }

    public async Task<ReportDetailDto> CreateAsync(
        CreateReportRequest request, string? reporterId, string? anonymousReporterId,
        CancellationToken ct = default)
    {
        var category = await _db.Categories.FirstOrDefaultAsync(c => c.Id == request.CategoryId, ct);
        if (category is null || !category.IsActive)
            throw AppException.BadRequest("La categoría no existe o no está activa.");

        if (request.OrganizationId is int orgId &&
            !await _db.Organizations.AnyAsync(o => o.Id == orgId && o.IsActive, ct))
            throw AppException.BadRequest("El organismo indicado no existe o no está activo.");

        var now = DateTime.UtcNow;
        var report = new Report
        {
            Id = Guid.NewGuid(),
            ReporterId = reporterId, // null para reportantes invitados
            AnonymousReporterId = anonymousReporterId, // sujeto del token invitado (null si registrado)
            CategoryId = request.CategoryId,
            OrganizationId = request.OrganizationId,
            Priority = request.Priority,
            Status = ReportStatus.Pending,
            Latitude = request.Latitude,
            Longitude = request.Longitude,
            // Texto libre del usuario: se limpia el HTML antes de guardar (XSS almacenado).
            Address = _sanitizer.Clean(request.Address) ?? string.Empty,
            Description = _sanitizer.Clean(request.Description),
            PhotoUrl = request.PhotoUrl,
            // Genérico desde Bloque D: se guarda tal cual el JSON que mandó el cliente, sin
            // pasar por ningún tipo C# específico de módulo.
            MetadataJson = request.Metadata?.GetRawText(),
            CreatedAt = now,
            UpdatedAt = now,
        };

        // Escritura cabecera-detalle en una transacción: la alerta y su primer registro de
        // estado se guardan juntos o no se guarda nada. Si algo falla, se revierte todo.
        await using var tx = await _db.Database.BeginTransactionAsync(ct);
        _db.Reports.Add(report);
        await _db.SaveChangesAsync(ct);
        await AddInitialStatusLogAsync(report, ct);
        await tx.CommitAsync(ct);

        // Solo las alertas de prioridad alta se empujan al mapa en tiempo real; las de prioridad
        // media/baja aparecen en la próxima recarga.
        if (report.Priority == Priority.High)
        {
            report.Category = category; // ya cargada arriba; ToListItem lee Category.Name/IconKey
            var listItem = ReportMapper.ToListItem(report, callerId: string.Empty, isFollowing: false, distanceMeters: null);
            await _realtime.NewReportNearbyAsync(report, listItem, ct);
            await _notifications.NotifyAuthoritiesOfHighPriorityReportAsync(report, ct);
        }

        // El creador es el reportante (registrado) o el invitado; nunca una autoridad acá.
        return (await GetByIdAsync(
            report.Id, reporterId ?? anonymousReporterId ?? string.Empty, callerIsAuthority: false, ct))!;
    }

    // Escribe el primer registro de estado ("creada", Pending, sin autoridad) de una alerta
    // recién insertada, dentro de la transacción de CreateAsync. Es virtual solo como punto de
    // extensión para los tests: uno de rollback lo sobreescribe para forzar una falla.
    protected virtual async Task AddInitialStatusLogAsync(Report report, CancellationToken ct)
    {
        _db.ReportStatusLogs.Add(new ReportStatusLog
        {
            Id = Guid.NewGuid(),
            ReportId = report.Id,
            AuthorityId = null,
            NewStatus = ReportStatus.Pending,
            InternalNote = "Alerta creada.",
            CreatedAt = report.CreatedAt,
        });
        await _db.SaveChangesAsync(ct);
    }

    public async Task<ReportDetailDto> ValidateAsync(
        Guid id, ValidateReportRequest request, string citizenId, CancellationToken ct = default)
    {
        var report = await _db.Reports.FirstOrDefaultAsync(a => a.Id == id, ct)
            ?? throw AppException.NotFound("La alerta no existe.");

        // Nadie puede validar su propio reporte (integridad de la reputación): si no, podría
        // autoconfirmarse para sumar puntos. Cubre al reportante registrado y al invitado.
        if (report.ReporterId == citizenId || report.AnonymousReporterId == citizenId)
            throw AppException.Forbidden("No podés validar tu propio reporte.");

        // Una validación por usuario. Chequeo amable; el índice único es la garantía real.
        if (await _db.ReportValidations.AnyAsync(v => v.ReportId == id && v.UserId == citizenId, ct))
            throw AppException.Conflict("Ya validaste esta alerta.");

        _db.ReportValidations.Add(new ReportValidation
        {
            Id = Guid.NewGuid(),
            ReportId = id,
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
        report.ConfirmationsCount = await _db.ReportValidations
            .CountAsync(v => v.ReportId == id && v.Vote == ValidationVote.Confirm, ct);
        report.FalseCount = await _db.ReportValidations
            .CountAsync(v => v.ReportId == id && v.Vote == ValidationVote.Reject, ct);
        report.UpdatedAt = DateTime.UtcNow;

        var becameVerified = false;
        var becameFalse = false;
        if (report.Status == ReportStatus.Pending)
        {
            if (report.ConfirmationsCount >= VerifyThreshold)
            {
                report.Status = ReportStatus.Verified;
                becameVerified = true;
            }
            else if (report.FalseCount >= FalseRejectThreshold && report.ConfirmationsCount < 1)
            {
                report.Status = ReportStatus.False;
                becameFalse = true;
            }
        }

        await _db.SaveChangesAsync(ct); // guarda conteos/estado sin importar la reputación

        // Reputación: siempre al validador; al reportante en la transición automática.
        await _reputation.AwardValidationCastAsync(citizenId, ct);
        if (becameVerified)
            await _reputation.AwardReportVerifiedAsync(report.ReporterId, ct);
        else if (becameFalse)
            await _reputation.PenalizeReportFalseByCommunityAsync(report.ReporterId, ct);

        // Las confirmaciones siempre cambian; el estado solo en una transición automática.
        await _realtime.ConfirmationsUpdatedAsync(report, ct);
        if (becameVerified || becameFalse)
        {
            await _realtime.StatusChangedAsync(report, ct);
            await _notifications.NotifyStatusChangedAsync(report, ct);
        }

        return (await GetByIdAsync(id, citizenId, callerIsAuthority: false, ct))!;
    }

    public async Task<ReportDetailDto> ChangeStatusAsync(
        Guid id, ChangeStatusRequest request, string authorityId, CancellationToken ct = default)
    {
        var report = await _db.Reports.FirstOrDefaultAsync(a => a.Id == id, ct)
            ?? throw AppException.NotFound("La alerta no existe.");

        if (report.Status is ReportStatus.Resolved or ReportStatus.False)
            throw AppException.Conflict("La alerta ya está cerrada (resuelta o falsa) y no puede cambiar de estado.");

        var previous = report.Status;
        report.Status = request.Status;
        report.UpdatedAt = DateTime.UtcNow;

        _db.ReportStatusLogs.Add(new ReportStatusLog
        {
            Id = Guid.NewGuid(),
            ReportId = id,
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
                case ReportStatus.Resolved:
                    await _reputation.AwardReportResolvedAsync(report.ReporterId, ct);
                    break;
                case ReportStatus.False:
                    await _reputation.PenalizeReportFalseByAuthorityAsync(report.ReporterId, ct);
                    break;
                case ReportStatus.Verified:
                    await _reputation.AwardReportVerifiedAsync(report.ReporterId, ct);
                    break;
            }
        }

        // El ciudadano que está viendo el detalle de esta alerta ve el cambio en vivo.
        await _realtime.StatusChangedAsync(report, ct);
        await _notifications.NotifyStatusChangedAsync(report, ct);

        return (await GetByIdAsync(id, authorityId, callerIsAuthority: true, ct))!;
    }

    public async Task FollowAsync(Guid id, string citizenId, CancellationToken ct = default)
    {
        if (!await _db.Reports.AnyAsync(a => a.Id == id, ct))
            throw AppException.NotFound("La alerta no existe.");

        if (await IsFollowingAsync(id, citizenId, ct))
            return; // idempotente

        _db.ReportFollows.Add(new ReportFollow
        {
            Id = Guid.NewGuid(),
            ReportId = id,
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
        var follow = await _db.ReportFollows
            .FirstOrDefaultAsync(f => f.ReportId == id && f.UserId == citizenId, ct);
        if (follow is null)
            return; // idempotente

        _db.ReportFollows.Remove(follow);
        await _db.SaveChangesAsync(ct);
    }

    public async Task CancelAsync(
        Guid id, string callerId, bool callerIsAuthority, CancellationToken ct = default)
    {
        // Las alertas ya canceladas se ven como inexistentes (404), igual que en las lecturas.
        var report = await _db.Reports.FirstOrDefaultAsync(
            a => a.Id == id && a.Status != ReportStatus.Cancelled, ct)
            ?? throw AppException.NotFound("La alerta no existe.");

        var isOwner = !string.IsNullOrEmpty(callerId) &&
            (report.ReporterId == callerId || report.AnonymousReporterId == callerId);
        if (!callerIsAuthority && !isOwner)
            throw AppException.Forbidden("No podés eliminar esta alerta.");

        // Solo se puede cancelar una alerta Pending sin actividad (nadie la validó todavía).
        if (report.Status != ReportStatus.Pending || report.ConfirmationsCount > 0 || report.FalseCount > 0)
            throw AppException.Conflict("Esta alerta ya no se puede eliminar porque tiene actividad.");

        report.Status = ReportStatus.Cancelled;
        report.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);

        // Cancelada se ve como inexistente: se avisa al mapa/detalle para que el marcador desaparezca.
        await _realtime.StatusChangedAsync(report, ct);
    }
}
