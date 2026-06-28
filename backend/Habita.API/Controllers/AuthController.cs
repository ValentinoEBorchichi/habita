using Habita.API.DTOs.Auth;
using Habita.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Habita.API.Controllers;

[ApiController]
[Route("api/auth")]
[AllowAnonymous]
public class AuthController : ControllerBase
{
    private readonly IAuthService _auth;

    public AuthController(IAuthService auth) => _auth = auth;

    /// <summary>Issues a 24h guest JWT (role Anonymous). No account is created.</summary>
    [HttpPost("guest")]
    public async Task<ActionResult<AuthResponse>> Guest(CancellationToken ct)
        => Ok(await _auth.CreateGuestAsync(ct));

    /// <summary>Registers a Citizen and returns access + refresh tokens. (Legacy direct path —
    /// kept as backup; the app uses register/request-code + register/verify.)</summary>
    [HttpPost("register")]
    public async Task<ActionResult<AuthResponse>> Register(RegisterRequest request, CancellationToken ct)
        => Ok(await _auth.RegisterAsync(request, ct));

    // --- Identity verification (agt.md §15) -----------------------------------

    /// <summary>Sends a 6-digit SMS code (mocked in dev) to start a verified guest session.</summary>
    [HttpPost("guest/request-code")]
    public async Task<IActionResult> RequestGuestCode(RequestPhoneCodeRequest request, CancellationToken ct)
    {
        await _auth.RequestGuestCodeAsync(request, ct);
        return NoContent();
    }

    /// <summary>Verifies the phone code and issues a guest token (with the verified phone claim).</summary>
    [HttpPost("guest/verify")]
    public async Task<ActionResult<AuthResponse>> VerifyGuest(VerifyPhoneCodeRequest request, CancellationToken ct)
        => Ok(await _auth.VerifyGuestPhoneAsync(request, ct));

    /// <summary>Sends a 6-digit email code (real SMTP) to start registration. 409 if email taken.</summary>
    [HttpPost("register/request-code")]
    public async Task<IActionResult> RequestRegisterCode(RequestEmailCodeRequest request, CancellationToken ct)
    {
        await _auth.RequestRegisterCodeAsync(request, ct);
        return NoContent();
    }

    /// <summary>Verifies the email code, then creates the Citizen account (returns tokens).</summary>
    [HttpPost("register/verify")]
    public async Task<ActionResult<AuthResponse>> VerifyRegistration(VerifyRegistrationRequest request, CancellationToken ct)
        => Ok(await _auth.VerifyRegistrationAsync(request, ct));

    /// <summary>Validates credentials and returns access + refresh tokens with the detected role.</summary>
    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request, CancellationToken ct)
        => Ok(await _auth.LoginAsync(request, ct));

    /// <summary>Rotates the refresh token and returns a new access token.</summary>
    [HttpPost("refresh")]
    public async Task<ActionResult<AuthResponse>> Refresh(RefreshRequest request, CancellationToken ct)
        => Ok(await _auth.RefreshAsync(request, ct));

    /// <summary>Sends a password-reset email (mocked in dev). Always returns 204.</summary>
    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword(ForgotPasswordRequest request, CancellationToken ct)
    {
        await _auth.ForgotPasswordAsync(request, ct);
        return NoContent();
    }

    /// <summary>Resets the password using the token from the email.</summary>
    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword(ResetPasswordRequest request, CancellationToken ct)
    {
        await _auth.ResetPasswordAsync(request, ct);
        return NoContent();
    }
}
