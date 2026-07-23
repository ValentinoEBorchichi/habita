using Habita.API.Configuration;
using MetadataExtractor;
using MetadataExtractor.Formats.Exif;
using Microsoft.Extensions.Options;

namespace Habita.API.Services;

// Descarga la foto ya subida a Firebase Storage y lee su EXIF con MetadataExtractor. Nunca deja
// pasar una excepción hacia el caller: cualquier falla (descarga, parseo, imagen sin EXIF) se
// traduce a NoGps, que el caller (ReportsController) usa para rechazar la foto sin romper el
// resto de la creación de la alerta (la foto sigue siendo opcional).
public class ImageValidationService : IImageValidationService
{
    // Regla de negocio: la foto debe haber sido tomada dentro de esta ventana respecto de "ahora"
    // en el servidor (en cualquier dirección — protege contra fotos viejas reusadas y contra
    // relojes de dispositivo desincronizados).
    private static readonly TimeSpan MaxTimestampDrift = TimeSpan.FromHours(2);

    private readonly HttpClient _http;
    private readonly string _expectedUrlPrefix;
    private readonly ILogger<ImageValidationService> _logger;

    public ImageValidationService(
        HttpClient http, IOptions<FirebaseOptions> firebaseOptions, ILogger<ImageValidationService> logger)
    {
        _http = http;
        // Guard SSRF: solo se descargan URLs del propio bucket configurado, nunca una URL
        // arbitraria que un cliente malicioso ponga en CreateReportRequest.PhotoUrl.
        _expectedUrlPrefix = $"https://firebasestorage.googleapis.com/v0/b/{firebaseOptions.Value.StorageBucket}/o/";
        _logger = logger;
    }

    public async Task<ImageValidationResult> ValidateAsync(string photoUrl, CancellationToken ct = default)
    {
        if (!photoUrl.StartsWith(_expectedUrlPrefix, StringComparison.Ordinal))
        {
            _logger.LogWarning("PhotoUrl fuera del bucket configurado, se rechaza sin descargar.");
            return ImageValidationResult.Invalid(ImageValidationReason.NoGps);
        }

        byte[] bytes;
        try
        {
            using var response = await _http.GetAsync(photoUrl, HttpCompletionOption.ResponseHeadersRead, ct);
            response.EnsureSuccessStatusCode();
            bytes = await response.Content.ReadAsByteArrayAsync(ct);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
        {
            _logger.LogWarning(ex, "No se pudo descargar la foto para validar su EXIF.");
            return ImageValidationResult.Invalid(ImageValidationReason.NoGps);
        }

        GpsDirectory? gps;
        try
        {
            using var stream = new MemoryStream(bytes);
            var directories = ImageMetadataReader.ReadMetadata(stream, string.Empty);
            gps = directories.OfType<GpsDirectory>().FirstOrDefault();
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "No se pudo leer el EXIF de la foto.");
            return ImageValidationResult.Invalid(ImageValidationReason.NoGps);
        }

        return Evaluate(gps, DateTime.UtcNow);
    }

    // Lógica pura (sin red ni parseo de bytes), separada para poder testearla con un GpsDirectory
    // construido a mano en vez de tener que fabricar un JPEG real con EXIF embebido.
    public static ImageValidationResult Evaluate(GpsDirectory? gps, DateTime nowUtc)
    {
        // GeoLocation es un struct (GetGeoLocation() devuelve GeoLocation?): "is not { } location"
        // matchea no-nulo y desempaqueta a la vez. Chequeo manual de (0,0): algunos dispositivos
        // escriben ese placeholder en vez de omitir el tag cuando no hubo fix de GPS real.
        if (gps is null || gps.GetGeoLocation() is not { } location || (location.Latitude == 0 && location.Longitude == 0))
            return ImageValidationResult.Invalid(ImageValidationReason.NoGps);

        // Fecha de captura en UTC leída del bloque GPS (GPSDateStamp/GPSTimeStamp — UTC por
        // especificación EXIF), NO de ExifSubIfdDirectory.TagDateTimeOriginal (hora LOCAL del
        // dispositivo, sin offset de zona horaria: comparada ingenuamente contra UtcNow rechazaría
        // fotos recién sacadas en cualquier huso horario que no sea UTC+0).
        if (!gps.TryGetGpsDate(out var capturedUtc))
            return ImageValidationResult.Invalid(ImageValidationReason.NoGps);

        var drift = (nowUtc - DateTime.SpecifyKind(capturedUtc, DateTimeKind.Utc)).Duration();
        if (drift > MaxTimestampDrift)
            return ImageValidationResult.Invalid(ImageValidationReason.StaleTimestamp);

        return ImageValidationResult.Valid;
    }
}
