using Habita.API.DTOs.Auth;

namespace Habita.API.Services;

public interface IAuthService
{
    Task<AuthResponse> CreateGuestAsync(CancellationToken ct = default);
    Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken ct = default);

    // Verificación de identidad
    // Envía un código SMS para iniciar una sesión de invitado verificada.
    Task RequestGuestCodeAsync(RequestPhoneCodeRequest request, CancellationToken ct = default);
    // Verifica el código del teléfono y emite un token de invitado con el claim del teléfono.
    Task<AuthResponse> VerifyGuestPhoneAsync(VerifyPhoneCodeRequest request, CancellationToken ct = default);
    // Envía un código por email para iniciar el registro (verifica antes que el email esté libre).
    Task RequestRegisterCodeAsync(RequestEmailCodeRequest request, CancellationToken ct = default);
    // Verifica el código del email y crea la cuenta de ciudadano.
    Task<AuthResponse> VerifyRegistrationAsync(VerifyRegistrationRequest request, CancellationToken ct = default);
    Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct = default);
    Task<AuthResponse> RefreshAsync(RefreshRequest request, CancellationToken ct = default);
    Task ForgotPasswordAsync(ForgotPasswordRequest request, CancellationToken ct = default);
    Task ResetPasswordAsync(ResetPasswordRequest request, CancellationToken ct = default);
}
