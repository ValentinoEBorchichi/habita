namespace Habita.API.Infrastructure;

// Error de dominio de cualquier feature (no encontrado, prohibido, conflicto, validación, …).
// GlobalExceptionHandler lo mapea a una respuesta ProblemDetails (RFC 7807).
public class AppException : Exception
{
    public int StatusCode { get; }
    public string Title { get; }

    // Datos extra para que el cliente distinga programáticamente entre variantes del mismo
    // error (ej. "reason" en el rechazo de foto), sin parsear el Title/Detail en texto libre.
    // GlobalExceptionHandler los copia a ProblemDetails.Extensions (propiedades planas en el JSON).
    public IDictionary<string, object?>? Extensions { get; }

    public AppException(int statusCode, string title, string? detail = null, IDictionary<string, object?>? extensions = null)
        : base(detail ?? title)
    {
        StatusCode = statusCode;
        Title = title;
        Extensions = extensions;
    }

    public static AppException NotFound(string title = "No se encontró el recurso.")
        => new(StatusCodes.Status404NotFound, title);

    public static AppException Forbidden(string title = "No tenés permiso para esta acción.")
        => new(StatusCodes.Status403Forbidden, title);

    public static AppException Conflict(string title)
        => new(StatusCodes.Status409Conflict, title);

    public static AppException BadRequest(string title)
        => new(StatusCodes.Status400BadRequest, title);

    public static AppException UnprocessableEntity(string title, IDictionary<string, object?>? extensions = null)
        => new(StatusCodes.Status422UnprocessableEntity, title, extensions: extensions);
}
