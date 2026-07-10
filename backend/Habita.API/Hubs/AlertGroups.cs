using System.Globalization;

namespace Habita.API.Hubs;

// Construye los nombres de grupo de SignalR que comparten AlertsHub (los clientes se unen) y
// AlertRealtimeNotifier (el servidor emite). Tener las claves en un solo lugar garantiza que un
// cliente que se unió a un grupo reciba los eventos enviados a él.
public static class AlertGroups
{
    // Grupo por alerta: todos los que están viendo el detalle de una alerta dada.
    public static string Alert(Guid id) => $"alert-{id}";

    // Grupo de cercanía para el mapa. Las coordenadas se redondean a 1 decimal (celda de ~11 km);
    // Resistencia entra en 1–2 celdas, suficiente para el MVP. Se usa cultura invariante para que
    // el separador decimal no cambie con el locale del servidor.
    public static string Area(double latitude, double longitude)
    {
        var lat = Math.Round(latitude, 1).ToString("0.0", CultureInfo.InvariantCulture);
        var lng = Math.Round(longitude, 1).ToString("0.0", CultureInfo.InvariantCulture);
        return $"geo-{lat}_{lng}";
    }
}
