namespace Habita.API.Services;

// Por qué una foto no pasó la validación antifraude. El cliente usa este valor (no el texto)
// para decidir qué copy mostrar — ver AppException.Extensions["reason"].
public enum ImageValidationReason
{
    // Sin coordenadas GPS legibles en el EXIF (falta el tag, o no se pudo leer/descargar la
    // imagen — mismo resultado para el usuario: no hay GPS confiable).
    NoGps,
    // Hay GPS, pero la fecha de captura (UTC, del bloque GPS) difiere más de 2hs de ahora.
    StaleTimestamp,
}

public record ImageValidationResult(bool IsValid, ImageValidationReason? Reason = null)
{
    public static readonly ImageValidationResult Valid = new(true);

    public static ImageValidationResult Invalid(ImageValidationReason reason) => new(false, reason);
}
