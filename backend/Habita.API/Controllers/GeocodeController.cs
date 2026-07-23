using Habita.API.DTOs.Geocoding;
using Habita.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Habita.API.Controllers;

// Proxy de geocoding para el buscador de "zona/dirección" del mapa del ciudadano. Cualquier
// token autenticado (incluido invitado, igual que ReportsController). Nunca devuelve 500 por una
// falla de Google: sin resultado es 204, no un error (ver GeocodingService).
[ApiController]
[Route("api/geocode")]
[Authorize]
public class GeocodeController : ControllerBase
{
    private const int MaxQueryLength = 200;

    private readonly IGeocodingService _geocoding;

    public GeocodeController(IGeocodingService geocoding) => _geocoding = geocoding;

    [HttpGet]
    public async Task<ActionResult<GeocodeResultDto>> Search([FromQuery] string query, CancellationToken ct)
    {
        var trimmed = query?.Trim() ?? string.Empty;
        if (trimmed.Length == 0)
            return NoContent();
        if (trimmed.Length > MaxQueryLength)
            trimmed = trimmed[..MaxQueryLength];

        var result = await _geocoding.SearchAsync(trimmed, ct);
        return result is null ? NoContent() : Ok(result);
    }
}
