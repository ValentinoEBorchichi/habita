using Habita.API.DTOs.Auth;

namespace Habita.API.Services;

public interface IAuthService
{
    Task<AuthResponse> CreateGuestAsync(CancellationToken ct = default);
    Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken ct = default);

    // --- Identity verification (agt.md §15) -----------------------------------
    /// <summary>Sends an SMS code to start a verified guest session.</summary>
    Task RequestGuestCodeAsync(RequestPhoneCodeRequest request, CancellationToken ct = default);
    /// <summary>Verifies the phone code and issues a guest token with the phone claim.</summary>
    Task<AuthResponse> VerifyGuestPhoneAsync(VerifyPhoneCodeRequest request, CancellationToken ct = default);
    /// <summary>Sends an email code to start registration (pre-checks the email is free).</summary>
    Task RequestRegisterCodeAsync(RequestEmailCodeRequest request, CancellationToken ct = default);
    /// <summary>Verifies the email code and creates the Citizen account.</summary>
    Task<AuthResponse> VerifyRegistrationAsync(VerifyRegistrationRequest request, CancellationToken ct = default);
    Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct = default);
    Task<AuthResponse> RefreshAsync(RefreshRequest request, CancellationToken ct = default);
    Task ForgotPasswordAsync(ForgotPasswordRequest request, CancellationToken ct = default);
    Task ResetPasswordAsync(ResetPasswordRequest request, CancellationToken ct = default);
}
