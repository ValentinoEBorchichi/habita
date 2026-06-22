namespace Habita.API.Services;

/// <summary>
/// Geo helpers for the nearby-alerts filter. A bounding box prefilters in SQL (using the
/// (Latitude, Longitude) index); the exact Haversine distance is then computed in memory.
/// </summary>
public static class GeoDistance
{
    private const double EarthRadiusMeters = 6_371_000;

    /// <summary>Great-circle distance between two points, in meters.</summary>
    public static double Meters(double lat1, double lng1, double lat2, double lng2)
    {
        var dLat = ToRad(lat2 - lat1);
        var dLng = ToRad(lng2 - lng1);
        var a = Math.Sin(dLat / 2) * Math.Sin(dLat / 2)
              + Math.Cos(ToRad(lat1)) * Math.Cos(ToRad(lat2))
              * Math.Sin(dLng / 2) * Math.Sin(dLng / 2);
        var c = 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(1 - a));
        return EarthRadiusMeters * c;
    }

    /// <summary>
    /// Latitude/longitude deltas that bound a circle of <paramref name="radiusKm"/> around
    /// the given latitude — used as a cheap SQL prefilter before the exact distance check.
    /// </summary>
    public static (double dLat, double dLng) BoundingDeltas(double lat, double radiusKm)
    {
        var dLat = radiusKm / 111.0;
        var cos = Math.Cos(ToRad(lat));
        var dLng = Math.Abs(cos) < 1e-6 ? 180.0 : radiusKm / (111.0 * cos);
        return (dLat, dLng);
    }

    private static double ToRad(double deg) => deg * Math.PI / 180.0;
}
