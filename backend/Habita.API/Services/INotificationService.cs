using Habita.API.DTOs.Notifications;
using Habita.API.Models;

namespace Habita.API.Services;

// Notificaciones (push + in-app) de las alertas. Se engancha en los mismos puntos que
// IReportRealtimeNotifier (SignalR) dentro de ReportService, pero es un mecanismo aparte: no
// requiere que el destinatario tenga la app abierta.
public interface INotificationService
{
    // Alerta de prioridad alta recién creada → push a todas las autoridades.
    Task NotifyAuthoritiesOfHighPriorityReportAsync(Report report, CancellationToken ct = default);

    // Cambió el estado de una alerta (transición automática o de autoridad) → push al
    // reportante (si es un usuario registrado) y a quienes la siguen.
    Task NotifyStatusChangedAsync(Report report, CancellationToken ct = default);

    // Centro de notificaciones in-app: las más recientes primero.
    Task<IReadOnlyList<NotificationDto>> ListAsync(string userId, CancellationToken ct = default);

    // Marca una notificación propia como leída. 404 si no existe o no es del caller.
    Task MarkReadAsync(Guid id, string userId, CancellationToken ct = default);
}
