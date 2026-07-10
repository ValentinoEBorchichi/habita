namespace Habita.API.Infrastructure;

// Error de dominio del flujo de autenticación (credenciales inválidas, token de refresh/reset
// inválido, etc.). GlobalExceptionHandler lo mapea a una respuesta ProblemDetails.
public class AuthException : Exception
{
    public int StatusCode { get; }
    public string Title { get; }

    public AuthException(int statusCode, string title, string? detail = null)
        : base(detail ?? title)
    {
        StatusCode = statusCode;
        Title = title;
    }
}
