using System.Net.Http.Json;
using System.Text.Json;
using Habita.API.Configuration;
using Habita.API.DTOs.Geocoding;
using Microsoft.Extensions.Options;

namespace Habita.API.Services;

// Google Geocoding API server-side (la key nunca sale del server). Ver IGeocodingService: nunca
// tira, siempre degrada a null.
public class GeocodingService : IGeocodingService
{
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    private readonly HttpClient _http;
    private readonly GeocodingOptions _options;
    private readonly ILogger<GeocodingService> _logger;

    public GeocodingService(HttpClient http, IOptions<GeocodingOptions> options, ILogger<GeocodingService> logger)
    {
        _http = http;
        _options = options.Value;
        _logger = logger;
    }

    public async Task<GeocodeResultDto?> SearchAsync(string query, CancellationToken ct = default)
    {
        if (!_options.IsConfigured || string.IsNullOrWhiteSpace(query))
            return null;

        try
        {
            // region/language sesgan los resultados hacia Argentina (la app es hiper-local a Resistencia).
            var url = "https://maps.googleapis.com/maps/api/geocode/json" +
                       $"?address={Uri.EscapeDataString(query)}&region=ar&language=es&key={Uri.EscapeDataString(_options.Key)}";

            var response = await _http.GetFromJsonAsync<GoogleGeocodeResponse>(url, JsonOptions, ct);
            if (response?.Status != "OK")
                return null;

            var location = response.Results?.FirstOrDefault()?.Geometry?.Location;
            return location is null ? null : new GeocodeResultDto(location.Lat, location.Lng);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException)
        {
            _logger.LogWarning(ex, "Geocoding request failed for query {Query}", query);
            return null;
        }
    }

    // DTOs internos del payload de Google (solo los campos que se usan).
    private record GoogleGeocodeResponse(List<GoogleGeocodeResult>? Results, string? Status);
    private record GoogleGeocodeResult(GoogleGeocodeGeometry? Geometry);
    private record GoogleGeocodeGeometry(GoogleGeocodeLocation? Location);
    private record GoogleGeocodeLocation(double Lat, double Lng);
}
