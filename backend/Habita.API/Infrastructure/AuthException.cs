namespace Habita.API.Infrastructure;

/// <summary>
/// Domain error in the auth flow (bad credentials, invalid refresh/reset token, etc.).
/// Mapped to a ProblemDetails response by <see cref="GlobalExceptionHandler"/>.
/// </summary>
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
