using Habita.API.DTOs.Alerts;
using Habita.API.Hubs;
using Habita.API.Models;
using Microsoft.AspNetCore.SignalR;

namespace Habita.API.Services;

// Emite los eventos de tiempo real de las alertas a los grupos de SignalR correctos. Deja la
// parte del hub fuera de AlertService para que la lógica de dominio no dependa de SignalR y sea
// testeable (los tests inyectan una implementación vacía).
public interface IAlertRealtimeNotifier
{
    // Apareció una alerta nueva de prioridad alta en su zona → se empuja al mapa.
    Task NewAlertNearbyAsync(Alert alert, AlertListItemDto listItem, CancellationToken ct = default);

    // Cambiaron las confirmaciones/rechazos → se actualiza a quienes ven el detalle.
    Task ConfirmationsUpdatedAsync(Alert alert, CancellationToken ct = default);

    // Cambió el estado de la alerta → se actualiza el detalle y el mapa.
    Task StatusChangedAsync(Alert alert, CancellationToken ct = default);
}

public sealed class AlertRealtimeNotifier : IAlertRealtimeNotifier
{
    private readonly IHubContext<AlertsHub> _hub;

    public AlertRealtimeNotifier(IHubContext<AlertsHub> hub) => _hub = hub;

    public Task NewAlertNearbyAsync(Alert alert, AlertListItemDto listItem, CancellationToken ct = default) =>
        _hub.Clients.Group(AlertGroups.Area(alert.Latitude, alert.Longitude))
            .SendAsync("NewAlertNearby", listItem, ct);

    public Task ConfirmationsUpdatedAsync(Alert alert, CancellationToken ct = default) =>
        _hub.Clients.Group(AlertGroups.Alert(alert.Id))
            .SendAsync("AlertConfirmationsUpdated", ToStatus(alert), ct);

    public async Task StatusChangedAsync(Alert alert, CancellationToken ct = default)
    {
        var payload = ToStatus(alert);
        // Se avisa al grupo del detalle y al de la zona: un cambio de estado puede cambiar el badge
        // en el detalle y agregar/quitar un marcador en el mapa.
        await _hub.Clients.Group(AlertGroups.Alert(alert.Id)).SendAsync("AlertStatusChanged", payload, ct);
        await _hub.Clients.Group(AlertGroups.Area(alert.Latitude, alert.Longitude))
            .SendAsync("AlertStatusChanged", payload, ct);
    }

    private static AlertRealtimeStatus ToStatus(Alert alert) => new(
        alert.Id,
        alert.Status.ToString(),
        alert.ConfirmationsCount,
        alert.FalseCount,
        alert.UpdatedAt);
}
