using Habita.API.Infrastructure;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace Habita.API.Hubs;

// Hub de tiempo real para las alertas. El JWT viaja en el handshake (el bearer se lee del query
// string access_token para las rutas /hubs en Program.cs). Los clientes se unen a un grupo por
// alerta para seguir un detalle y a un grupo de cercanía para seguir el mapa; el servidor emite
// los eventos a esos grupos desde ReportRealtimeNotifier.
// Bloque C: los nombres de los métodos son el contrato SignalR — el cliente los invoca por
// nombre. Se alinearon con la entidad Report (antes SubscribeToAlert/..., congelados hasta acá).
[Authorize]
public class ReportsHub : Hub
{
    // Tenant del caller (claim del JWT del handshake). Sin claim → los grupos usan tenant 0, que
    // ningún notifier emite: la conexión queda aislada (fail-closed), como el filtro de EF.
    private int TenantId => Context.User?.GetTenantId() ?? 0;

    // Se une al grupo de un solo reporte (vista de detalle), acotado a su tenant.
    public Task SubscribeToReport(string reportId) =>
        Groups.AddToGroupAsync(Context.ConnectionId, ReportGroups.Report(TenantId, Guid.Parse(reportId)));

    public Task UnsubscribeFromReport(string reportId) =>
        Groups.RemoveFromGroupAsync(Context.ConnectionId, ReportGroups.Report(TenantId, Guid.Parse(reportId)));

    // Se une al grupo de cercanía de la zona del mapa que ve el usuario, acotado a su tenant.
    public Task SubscribeToArea(double latitude, double longitude) =>
        Groups.AddToGroupAsync(Context.ConnectionId, ReportGroups.Area(TenantId, latitude, longitude));

    public Task UnsubscribeFromArea(double latitude, double longitude) =>
        Groups.RemoveFromGroupAsync(Context.ConnectionId, ReportGroups.Area(TenantId, latitude, longitude));
}
