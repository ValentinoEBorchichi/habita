namespace Habita.API.Services;

// Utilidades geográficas para el filtro de alertas cercanas. Un rectángulo prefiltra en SQL
// (usando el índice (Latitude, Longitude)); la distancia Haversine exacta se calcula en memoria.
public static class GeoDistance
{
    private const double EarthRadiusMeters = 6_371_000;

    // Distancia de círculo máximo entre dos puntos, en metros.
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

    // Deltas de latitud/longitud que acotan un círculo de radiusKm alrededor de la latitud dada;
    // se usan como prefiltro barato en SQL antes del cálculo exacto de distancia.
    public static (double dLat, double dLng) BoundingDeltas(double lat, double radiusKm)
    {
        var dLat = radiusKm / 111.0;
        var cos = Math.Cos(ToRad(lat));
        var dLng = Math.Abs(cos) < 1e-6 ? 180.0 : radiusKm / (111.0 * cos);
        return (dLat, dLng);
    }

    private static double ToRad(double deg) => deg * Math.PI / 180.0;
}
