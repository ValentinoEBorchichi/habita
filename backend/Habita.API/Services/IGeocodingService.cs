using Habita.API.DTOs.Geocoding;

namespace Habita.API.Services;

// Resuelve texto libre (zona/dirección) a coordenadas vía Google Geocoding API. A diferencia de
// Firebase, nunca falla fuerte: sin key configurada, sin resultado, o ante cualquier error de la
// llamada (timeout, HTTP, JSON), devuelve null en vez de tirar. Es una mejora de búsqueda, no
// algo crítico.
public interface IGeocodingService
{
    Task<GeocodeResultDto?> SearchAsync(string query, CancellationToken ct = default);
}
