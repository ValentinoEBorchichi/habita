using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace Habita.API.Hubs;

// Hub de tiempo real para las alertas. El JWT viaja en el handshake (el bearer se lee del query
// string access_token para las rutas /hubs en Program.cs). Los clientes se unen a un grupo por
// alerta para seguir un detalle y a un grupo de cercanía para seguir el mapa; el servidor emite
// los eventos a esos grupos desde AlertRealtimeNotifier.
[Authorize]
public class AlertsHub : Hub
{
    // Se une al grupo de una sola alerta (vista de detalle).
    public Task SubscribeToAlert(string alertId) =>
        Groups.AddToGroupAsync(Context.ConnectionId, AlertGroups.Alert(Guid.Parse(alertId)));

    public Task UnsubscribeFromAlert(string alertId) =>
        Groups.RemoveFromGroupAsync(Context.ConnectionId, AlertGroups.Alert(Guid.Parse(alertId)));

    // Se une al grupo de cercanía de la zona del mapa que ve el usuario.
    public Task SubscribeToArea(double latitude, double longitude) =>
        Groups.AddToGroupAsync(Context.ConnectionId, AlertGroups.Area(latitude, longitude));

    public Task UnsubscribeFromArea(double latitude, double longitude) =>
        Groups.RemoveFromGroupAsync(Context.ConnectionId, AlertGroups.Area(latitude, longitude));
}
