using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace Habita.API.Hubs;

/// <summary>
/// Real-time hub for alerts (agt.md §12). JWT travels in the handshake (the bearer is read from
/// the <c>access_token</c> query string for <c>/hubs</c> paths in Program.cs). Clients join a
/// per-alert group to follow a detail and a proximity group to follow the map; the server emits
/// <c>AlertStatusChanged</c> / <c>AlertConfirmationsUpdated</c> / <c>NewAlertNearby</c> to those
/// groups from <see cref="Habita.API.Services.AlertRealtimeNotifier"/>.
/// </summary>
[Authorize]
public class AlertsHub : Hub
{
    /// <summary>Join the group for a single alert (detail view).</summary>
    public Task SubscribeToAlert(string alertId) =>
        Groups.AddToGroupAsync(Context.ConnectionId, AlertGroups.Alert(Guid.Parse(alertId)));

    public Task UnsubscribeFromAlert(string alertId) =>
        Groups.RemoveFromGroupAsync(Context.ConnectionId, AlertGroups.Alert(Guid.Parse(alertId)));

    /// <summary>Join the proximity group for the caller's current map area.</summary>
    public Task SubscribeToArea(double latitude, double longitude) =>
        Groups.AddToGroupAsync(Context.ConnectionId, AlertGroups.Area(latitude, longitude));

    public Task UnsubscribeFromArea(double latitude, double longitude) =>
        Groups.RemoveFromGroupAsync(Context.ConnectionId, AlertGroups.Area(latitude, longitude));
}
