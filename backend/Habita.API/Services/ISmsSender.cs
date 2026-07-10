namespace Habita.API.Services;

// Envía códigos de verificación por SMS (chequeo de identidad por teléfono para invitados).
public interface ISmsSender
{
    Task SendVerificationCodeAsync(string phone, string code, CancellationToken ct = default);
}
