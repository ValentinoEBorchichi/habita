using Habita.API.DTOs.Auth;
using Habita.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Habita.API.Controllers;

[ApiController]
[Route("api/auth")]
[AllowAnonymous]
public class AuthController : ControllerBase
{
    private readonly IAuthService _auth;

    public AuthController(IAuthService auth) => _auth = auth;

    // Emite un JWT de invitado de 24h (rol Anonymous). No crea ninguna cuenta.
    [HttpPost("guest")]
    public async Task<ActionResult<AuthResponse>> Guest(CancellationToken ct)
        => Ok(await _auth.CreateGuestAsync(ct));

    // Registra un ciudadano y devuelve tokens de acceso + refresh. (Camino directo antiguo,
    // se mantiene de respaldo; la app usa register/request-code + register/verify.)
    [HttpPost("register")]
    public async Task<ActionResult<AuthResponse>> Register(RegisterRequest request, CancellationToken ct)
        => Ok(await _auth.RegisterAsync(request, ct));

    // Envía un código SMS de 6 dígitos (mock en dev) para iniciar una sesión de invitado verificada.
    // Rate limit: 5 cada 5 min por IP (frena spam de SMS).
    [HttpPost("guest/request-code")]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> RequestGuestCode(RequestPhoneCodeRequest request, CancellationToken ct)
    {
        await _auth.RequestGuestCodeAsync(request, ct);
        return NoContent();
    }

    // Verifica el código del teléfono y emite un token de invitado (con el claim del teléfono).
    [HttpPost("guest/verify")]
    public async Task<ActionResult<AuthResponse>> VerifyGuest(VerifyPhoneCodeRequest request, CancellationToken ct)
        => Ok(await _auth.VerifyGuestPhoneAsync(request, ct));

    // Envía un código de 6 dígitos por email (SMTP real) para iniciar el registro. 409 si el email existe.
    // Rate limit: 5 cada 5 min por IP (frena spam de email).
    [HttpPost("register/request-code")]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> RequestRegisterCode(RequestEmailCodeRequest request, CancellationToken ct)
    {
        await _auth.RequestRegisterCodeAsync(request, ct);
        return NoContent();
    }

    // Verifica el código del email y crea la cuenta de ciudadano (devuelve tokens).
    [HttpPost("register/verify")]
    public async Task<ActionResult<AuthResponse>> VerifyRegistration(VerifyRegistrationRequest request, CancellationToken ct)
        => Ok(await _auth.VerifyRegistrationAsync(request, ct));

    // Valida las credenciales y devuelve tokens de acceso + refresh con el rol detectado.
    // Rate limit: 5 cada 5 min por IP (frena fuerza bruta).
    [HttpPost("login")]
    [EnableRateLimiting("auth")]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request, CancellationToken ct)
        => Ok(await _auth.LoginAsync(request, ct));

    // Rota el refresh token y devuelve un nuevo access token.
    [HttpPost("refresh")]
    public async Task<ActionResult<AuthResponse>> Refresh(RefreshRequest request, CancellationToken ct)
        => Ok(await _auth.RefreshAsync(request, ct));

    // Envía el email de recuperación de contraseña (mock en dev). Siempre devuelve 204.
    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword(ForgotPasswordRequest request, CancellationToken ct)
    {
        await _auth.ForgotPasswordAsync(request, ct);
        return NoContent();
    }

    // Restablece la contraseña usando el token del email.
    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword(ResetPasswordRequest request, CancellationToken ct)
    {
        await _auth.ResetPasswordAsync(request, ct);
        return NoContent();
    }
}
