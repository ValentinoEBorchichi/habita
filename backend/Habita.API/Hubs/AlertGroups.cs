using System.Globalization;

namespace Habita.API.Hubs;

/// <summary>
/// Builds the SignalR group names shared by <see cref="AlertsHub"/> (clients join) and
/// <see cref="Habita.API.Services.AlertRealtimeNotifier"/> (server emits). Keeping the keys in
/// one place guarantees a client that joined a group receives the events sent to it.
/// </summary>
public static class AlertGroups
{
    /// <summary>Per-alert group: everyone viewing the detail of a given alert.</summary>
    public static string Alert(Guid id) => $"alert-{id}";

    /// <summary>
    /// Proximity group for the map. Coordinates are rounded to 1 decimal (~11 km cell);
    /// Resistencia fits in 1–2 cells, enough for the city-scale MVP. Invariant culture so the
    /// decimal separator never drifts with the server locale.
    /// </summary>
    public static string Area(double latitude, double longitude)
    {
        var lat = Math.Round(latitude, 1).ToString("0.0", CultureInfo.InvariantCulture);
        var lng = Math.Round(longitude, 1).ToString("0.0", CultureInfo.InvariantCulture);
        return $"geo-{lat}_{lng}";
    }
}
