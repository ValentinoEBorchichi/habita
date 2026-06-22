using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Infrastructure;

namespace Habita.API.Infrastructure;

/// <summary>
/// Translates unhandled exceptions into RFC 7807 ProblemDetails responses.
/// <see cref="AuthException"/> maps to its declared status; anything else is a 500.
/// </summary>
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
            _logger.LogError(exception, "Unhandled exception");

        context.Response.StatusCode = status;

        return await _problemDetails.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = context,
            Exception = exception,
            ProblemDetails = new ProblemDetails
            {
                Status = status,
                Title = title,
                Detail = detail,
            },
        });
    }
}
