using Habita.API.DTOs.Alerts;
using Habita.API.Hubs;
using Habita.API.Models;
using Microsoft.AspNetCore.SignalR;

namespace Habita.API.Services;

/// <summary>
/// Emits the alert real-time events (agt.md §12) to the right SignalR groups. Keeps the hub
/// plumbing out of <see cref="AlertService"/> so the domain logic stays free of SignalR types and
/// stays testable (the tests inject a no-op).
/// </summary>
public interface IAlertRealtimeNotifier
{
    /// <summary>A new High-priority alert appeared in its area → push it to the map.</summary>
    Task NewAlertNearbyAsync(Alert alert, AlertListItemDto listItem, CancellationToken ct = default);

    /// <summary>Confirmations/rejects changed → update the detail viewers.</summary>
    Task ConfirmationsUpdatedAsync(Alert alert, CancellationToken ct = default);

    /// <summary>The alert's status changed → update the detail viewers and the map.</summary>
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
        // Detail viewers (per-alert group) and the map (proximity group): a status change can both
        // flip the badge in the detail and add/remove a marker (Verified/False/Resolved/Cancelled).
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
