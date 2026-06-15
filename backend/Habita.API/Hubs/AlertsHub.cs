using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace Habita.API.Hubs;

[Authorize]
public class AlertsHub : Hub
{
    // Real-time events (AlertStatusChanged, AlertConfirmationsUpdated, NewAlertNearby)
    // are emitted from services in later phases.
}
