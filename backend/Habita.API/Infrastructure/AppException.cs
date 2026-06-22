namespace Habita.API.Infrastructure;

/// <summary>
/// Domain error in any feature (not-found, forbidden, conflict, validation, …).
/// Mapped to an RFC 7807 ProblemDetails response by <see cref="GlobalExceptionHandler"/>.
/// </summary>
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
