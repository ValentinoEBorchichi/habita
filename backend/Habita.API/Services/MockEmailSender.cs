namespace Habita.API.Services;

// Emisor de email de desarrollo: registra el token de recuperación en logs en vez de enviar mail.
// En producción se reemplaza por una implementación SMTP real.
public class MockEmailSender : IEmailSender
{
    private readonly ILogger<MockEmailSender> _logger;

    public MockEmailSender(ILogger<MockEmailSender> logger) => _logger = logger;

    public Task SendPasswordResetAsync(string email, string resetToken, CancellationToken ct = default)
    {
        _logger.LogInformation(
            "[DEV] Password reset for {Email}. Reset token:\n{Token}",
            email, resetToken);
        return Task.CompletedTask;
    }

    public Task SendVerificationCodeAsync(string email, string code, CancellationToken ct = default)
    {
        _logger.LogInformation("[DEV] Email verification code for {Email}: {Code}", email, code);
        return Task.CompletedTask;
    }
}
