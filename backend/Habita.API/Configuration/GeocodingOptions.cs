namespace Habita.API.Configuration;

// Configuración de Google Geocoding API para el buscador de "zona/dirección" del mapa del
// ciudadano. La key es DISTINTA de la de Google Maps del cliente (app.json): esa está
// restringida al paquete Android y no sirve para llamadas server-side; esta se restringe por IP.
// A diferencia de Firebase, NO es fail-fast: si falta la key, el buscador de lugares simplemente
// no encuentra resultado (ver GeocodingService), la búsqueda por categoría sigue funcionando igual.
public class GeocodingOptions
{
    public const string SectionName = "Geocoding";

    public string Key { get; set; } = string.Empty;

    public bool IsConfigured => !string.IsNullOrWhiteSpace(Key);
}
