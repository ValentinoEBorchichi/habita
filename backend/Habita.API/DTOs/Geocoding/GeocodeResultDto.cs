namespace Habita.API.DTOs.Geocoding;

// Coordenadas resueltas de un texto de búsqueda (zona/dirección). Espejo de
// mobile/src/types/api.ts GeocodeResult.
public record GeocodeResultDto(double Latitude, double Longitude);
