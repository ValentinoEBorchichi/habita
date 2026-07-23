using System.Globalization;

namespace Habita.API.Hubs;

// Construye los nombres de grupo de SignalR que comparten ReportsHub (los clientes se unen) y
// ReportRealtimeNotifier (el servidor emite). Tener las claves en un solo lugar garantiza que un
// cliente que se unió a un grupo reciba los eventos enviados a él.
//
// Bloque B: todos los grupos llevan prefijo de tenant ("t{tenantId}-"). El hub arma la clave con
// el tenant del claim del caller; el notifier con el tenant del reporte. Así un evento de un
// municipio nunca llega a la conexión de otro, aunque coincidan el id de reporte o la celda geo.
public static class ReportGroups
{
    // Grupo por alerta: todos los que están viendo el detalle de una alerta dada, dentro del tenant.
    public static string Report(int tenantId, Guid id) => $"{TenantPrefix(tenantId)}report-{id}";

    // Grupo de cercanía para el mapa. Las coordenadas se redondean a 1 decimal (celda de ~11 km);
    // Resistencia entra en 1–2 celdas, suficiente para el MVP. Se usa cultura invariante para que
    // el separador decimal no cambie con el locale del servidor.
    public static string Area(int tenantId, double latitude, double longitude)
    {
        var lat = Math.Round(latitude, 1).ToString("0.0", CultureInfo.InvariantCulture);
        var lng = Math.Round(longitude, 1).ToString("0.0", CultureInfo.InvariantCulture);
        return $"{TenantPrefix(tenantId)}geo-{lat}_{lng}";
    }

    private static string TenantPrefix(int tenantId) => $"t{tenantId}-";
}
