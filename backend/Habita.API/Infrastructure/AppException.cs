namespace Habita.API.Infrastructure;

// Error de dominio de cualquier feature (no encontrado, prohibido, conflicto, validación, …).
// GlobalExceptionHandler lo mapea a una respuesta ProblemDetails (RFC 7807).
public class AppException : Exception
{
    public int StatusCode { get; }
    public string Title { get; }

    public AppException(int statusCode, string title, string? detail = null)
        : base(detail ?? title)
    {
        StatusCode = statusCode;
        Title = title;
    }

    public static AppException NotFound(string title = "No se encontró el recurso.")
        => new(StatusCodes.Status404NotFound, title);

    public static AppException Forbidden(string title = "No tenés permiso para esta acción.")
        => new(StatusCodes.Status403Forbidden, title);

    public static AppException Conflict(string title)
        => new(StatusCodes.Status409Conflict, title);

    public static AppException BadRequest(string title)
        => new(StatusCodes.Status400BadRequest, title);
}
