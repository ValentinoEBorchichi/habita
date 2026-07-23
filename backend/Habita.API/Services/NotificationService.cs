using Habita.API.Data;
using Habita.API.DTOs.Notifications;
using Habita.API.Infrastructure;
using Habita.API.Models;
using Habita.API.Models.Enums;
using Microsoft.EntityFrameworkCore;

namespace Habita.API.Services;

public class NotificationService : INotificationService
{
    private readonly AppDbContext _db;
    private readonly IPushMessagingClient _push;
    private readonly ILogger<NotificationService> _logger;

    public NotificationService(AppDbContext db, IPushMessagingClient push, ILogger<NotificationService> logger)
    {
        _db = db;
        _push = push;
        _logger = logger;
    }

    public async Task NotifyAuthoritiesOfHighPriorityAlertAsync(Alert alert, CancellationToken ct = default)
    {
        // Se consulta AspNetUserRoles/AspNetRoles directo por EF en vez de UserManager.GetUsersInRoleAsync:
        // más liviano acá y testeable con el mismo TestDb en SQLite que usa el resto del proyecto,
        // sin tener que levantar un UserManager completo solo para esta lectura.
        var recipientIds = await (
            from userRole in _db.UserRoles
            join role in _db.Roles on userRole.RoleId equals role.Id
            where role.Name == nameof(UserRole.Authority)
            select userRole.UserId
        ).ToListAsync(ct);
        if (recipientIds.Count == 0)
            return;

        var title = "Alerta de prioridad alta";
        var body = $"{alert.Category.Name} reportado en {alert.Address}";
        var data = new Dictionary<string, string> { ["type"] = "NewAlertNearby", ["alertId"] = alert.Id.ToString() };

        await DispatchAsync(recipientIds, NotificationType.NewAlertNearby, alert.Id, title, body, data, ct);
    }

    public async Task NotifyStatusChangedAsync(Alert alert, CancellationToken ct = default)
    {
        var followerIds = await _db.AlertFollows
            .Where(f => f.AlertId == alert.Id)
            .Select(f => f.UserId)
            .ToListAsync(ct);

        var recipientIds = followerIds.ToHashSet();
        // El reportante invitado no tiene fila de usuario ni PushToken: no puede recibir push.
        if (!string.IsNullOrEmpty(alert.ReporterId))
            recipientIds.Add(alert.ReporterId);

        if (recipientIds.Count == 0)
            return;

        var title = "Tu reporte cambió de estado";
        var body = $"Ahora está: {StatusLabel(alert.Status)}";
        var data = new Dictionary<string, string> { ["type"] = "AlertStatusChanged", ["alertId"] = alert.Id.ToString() };

        await DispatchAsync(recipientIds, NotificationType.AlertStatusChanged, alert.Id, title, body, data, ct);
    }

    private async Task DispatchAsync(
        IReadOnlyCollection<string> recipientIds, NotificationType type, Guid alertId,
        string title, string body, IReadOnlyDictionary<string, string> data, CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        // Se guarda la notificación in-app para cada destinatario aunque no tenga ningún
        // PushToken registrado: el centro de notificaciones no debería depender de haber
        // aceptado el permiso push.
        _db.Notifications.AddRange(recipientIds.Select(userId => new Notification
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            Type = type,
            AlertId = alertId,
            Title = title,
            Body = body,
            Read = false,
            CreatedAt = now,
        }));
        await _db.SaveChangesAsync(ct);

        var tokens = await _db.PushTokens
            .Where(p => recipientIds.Contains(p.UserId))
            .ToListAsync(ct);
        if (tokens.Count == 0)
        {
            _logger.LogInformation(
                "Push {Type} (alerta {AlertId}): {RecipientCount} destinatario(s), ninguno con PushToken registrado; no se llama a FCM.",
                type, alertId, recipientIds.Count);
            return;
        }

        var messages = tokens
            .Select(t => new PushMessage(t.FcmToken, title, body, data))
            .ToList();

        IReadOnlyList<PushSendResult> results;
        try
        {
            results = await _push.SendAsync(messages, ct);
        }
        catch (Exception ex)
        {
            // Un push que falla nunca debe tirar abajo la creación/cambio de estado de la
            // alerta: ya quedó en el centro in-app, el push es un canal aparte y best-effort.
            _logger.LogError(ex,
                "Push {Type} (alerta {AlertId}): falló el envío a FCM para {TokenCount} token(s).",
                type, alertId, messages.Count);
            return;
        }

        foreach (var result in results)
        {
            // IsSuccess acá significa "FCM aceptó el mensaje para entrega", no "el dispositivo
            // lo mostró" — si esto sale en true y el push nunca llega, el problema está río
            // abajo de este servicio (Google → dispositivo), no en este código.
            if (result.Success)
                _logger.LogInformation(
                    "Push {Type} (alerta {AlertId}): FCM aceptó el mensaje para el token {TokenPrefix}...",
                    type, alertId, TokenPrefix(result.Token));
            else
                _logger.LogWarning(
                    "Push {Type} (alerta {AlertId}): FCM rechazó el token {TokenPrefix}... (inválido: {TokenInvalid}).",
                    type, alertId, TokenPrefix(result.Token), result.TokenInvalid);
        }

        var invalidTokens = results.Where(r => r.TokenInvalid).Select(r => r.Token).ToHashSet();
        if (invalidTokens.Count == 0)
            return;

        _logger.LogInformation(
            "Push {Type} (alerta {AlertId}): se borran {Count} token(s) inválido(s) de PushTokens.",
            type, alertId, invalidTokens.Count);
        _db.PushTokens.RemoveRange(tokens.Where(t => invalidTokens.Contains(t.FcmToken)));
        await _db.SaveChangesAsync(ct);
    }

    private static string TokenPrefix(string token) => token.Length <= 12 ? token : token[..12];

    private const int MaxListSize = 50;

    public async Task<IReadOnlyList<NotificationDto>> ListAsync(string userId, CancellationToken ct = default)
        => await _db.Notifications.AsNoTracking()
            .Where(n => n.UserId == userId)
            .OrderByDescending(n => n.CreatedAt)
            .Take(MaxListSize)
            .Select(n => new NotificationDto(n.Id, n.Type.ToString(), n.AlertId, n.Title, n.Body, n.Read, n.CreatedAt))
            .ToListAsync(ct);

    public async Task MarkReadAsync(Guid id, string userId, CancellationToken ct = default)
    {
        var notification = await _db.Notifications
            .FirstOrDefaultAsync(n => n.Id == id && n.UserId == userId, ct)
            ?? throw AppException.NotFound("La notificación no existe.");

        notification.Read = true;
        await _db.SaveChangesAsync(ct);
    }

    private static string StatusLabel(AlertStatus status) => status switch
    {
        AlertStatus.Pending => "Pendiente",
        AlertStatus.Verified => "Verificada",
        AlertStatus.False => "Falsa",
        AlertStatus.InProgress => "En camino",
        AlertStatus.Resolved => "Resuelta",
        AlertStatus.Cancelled => "Cancelada",
        _ => status.ToString(),
    };
}
