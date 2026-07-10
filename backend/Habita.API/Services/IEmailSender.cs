namespace Habita.API.Services;

public interface IEmailSender
{
    Task SendPasswordResetAsync(string email, string resetToken, CancellationToken ct = default);

    // Envía un código de verificación de 6 dígitos para el registro por email.
    Task SendVerificationCodeAsync(string email, string code, CancellationToken ct = default);
}
