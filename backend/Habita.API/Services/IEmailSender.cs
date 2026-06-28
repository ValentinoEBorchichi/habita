namespace Habita.API.Services;

public interface IEmailSender
{
    Task SendPasswordResetAsync(string email, string resetToken, CancellationToken ct = default);

    /// <summary>Sends a 6-digit verification code for email-based registration (§ identidad).</summary>
    Task SendVerificationCodeAsync(string email, string code, CancellationToken ct = default);
}
