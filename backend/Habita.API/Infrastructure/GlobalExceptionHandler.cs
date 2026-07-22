using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Infrastructure;

namespace Habita.API.Infrastructure;

// Traduce las excepciones no manejadas a respuestas ProblemDetails (RFC 7807).
// AuthException/AppException mapean a su status declarado; cualquier otra cosa es un 500.
public class GlobalExceptionHandler : IExceptionHandler
{
    private readonly IProblemDetailsService _problemDetails;
    private readonly ILogger<GlobalExceptionHandler> _logger;

    public GlobalExceptionHandler(
        IProblemDetailsService problemDetails,
        ILogger<GlobalExceptionHandler> logger)
    {
        _problemDetails = problemDetails;
        _logger = logger;
    }

    public async ValueTask<bool> TryHandleAsync(
        HttpContext context, Exception exception, CancellationToken ct)
    {
        var (status, title, detail) = exception switch
        {
            AuthException auth => (auth.StatusCode, auth.Title, auth.Message == auth.Title ? null : auth.Message),
            AppException app => (app.StatusCode, app.Title, app.Message == app.Title ? null : app.Message),
            _ => (StatusCodes.Status500InternalServerError, "Ocurrió un error inesperado.", (string?)null),
        };

        if (status >= 500)
            _logger.LogError(exception, "Excepción no manejada");

        context.Response.StatusCode = status;

        var problemDetails = new ProblemDetails
        {
            Status = status,
            Title = title,
            Detail = detail,
        };
        // ej. AppException.UnprocessableEntity(..., reason: "NoGps") → el cliente lee
        // response.data.reason sin tener que parsear el Title/Detail en texto libre.
        if (exception is AppException { Extensions: { } extensions })
            foreach (var (key, value) in extensions)
                problemDetails.Extensions[key] = value;

        return await _problemDetails.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = context,
            Exception = exception,
            ProblemDetails = problemDetails,
        });
    }
}
