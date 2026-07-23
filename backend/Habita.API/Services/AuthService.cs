using Habita.API.Configuration;
using Habita.API.Data;
using Habita.API.DTOs.Auth;
using Habita.API.Infrastructure;
using Habita.API.Models;
using Habita.API.Models.Enums;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Habita.API.Services;

public class AuthService : IAuthService
{
    private readonly UserManager<User> _users;
    private readonly AppDbContext _db;
    private readonly ITokenService _tokens;
    private readonly IEmailSender _email;
    private readonly IVerificationService _verification;
    private readonly ITextSanitizer _sanitizer;
    private readonly JwtOptions _jwt;
    private readonly TenancyOptions _tenancy;

    public AuthService(
        UserManager<User> users,
        AppDbContext db,
        ITokenService tokens,
        IEmailSender email,
        IVerificationService verification,
        ITextSanitizer sanitizer,
        IOptions<JwtOptions> jwt,
        IOptions<TenancyOptions> tenancy)
    {
        _users = users;
        _db = db;
        _tokens = tokens;
        _email = email;
        _verification = verification;
        _sanitizer = sanitizer;
        _jwt = jwt.Value;
        _tenancy = tenancy.Value;
    }

    public Task<AuthResponse> CreateGuestAsync(CancellationToken ct = default)
        => Task.FromResult(BuildGuest(phone: null));

    // Arma una sesión de invitado (JWT anónimo, sin usuario en base, sin refresh). Al expirar
    // (24h) el cliente pide otra. El teléfono verificado va como claim del token para que la
    // sesión lo lleve sin persistir nada extra.
    private AuthResponse BuildGuest(string? phone)
    {
        var guestId = Guid.NewGuid().ToString();
        // El invitado cae al tenant por defecto (config) hasta que exista resolución por
        // subdominio/app-build (backlog). Su JWT lleva el claim tenant_id como cualquier otro.
        var (access, expiresAt) = _tokens.CreateAccessToken(
            guestId, email: null, role: nameof(UserRole.Anonymous),
            _tenancy.DefaultTenantId, TimeSpan.FromHours(_jwt.GuestTokenHours), phone);

        var summary = new UserSummaryDto(guestId, string.Empty, "Invitado", nameof(UserRole.Anonymous));
        return new AuthResponse(access, null, expiresAt, summary);
    }

    public Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken ct = default)
        => CreateCitizenAsync(
            request.Email, request.Password, request.DisplayName, request.Zone,
            emailConfirmed: false, ct);

    // Crea un ciudadano (cuenta + rol en una transacción) y emite los tokens. Lo comparten el
    // registro directo y el registro verificado; este último pasa emailConfirmed = true.
    private async Task<AuthResponse> CreateCitizenAsync(
        string email, string password, string displayName, string? zone,
        bool emailConfirmed, CancellationToken ct)
    {
        if (await _users.FindByEmailAsync(email) is not null)
            throw new AuthException(StatusCodes.Status409Conflict, "Ese email ya está registrado.");

        var user = new User
        {
            UserName = email,
            Email = email,
            EmailConfirmed = emailConfirmed,
            // Los campos de texto libre se limpian antes de guardar (XSS almacenado).
            DisplayName = _sanitizer.Clean(displayName) ?? string.Empty,
            Zone = _sanitizer.Clean(zone),
            Role = UserRole.Citizen, // copia desnormalizada, guardada en la misma fila.
            // Tenant del registro nuevo (config). Se setea explícito porque User no es ITenantOwned.
            TenantId = _tenancy.DefaultTenantId,
            CreatedAt = DateTime.UtcNow,
        };

        // La copia (User.Role) y la fuente de verdad (AspNetUserRoles) quedan consistentes en una
        // sola transacción: si falla la asignación del rol, también se revierte el insert del usuario.
        await using var tx = await _db.Database.BeginTransactionAsync(ct);

        var created = await _users.CreateAsync(user, password);
        if (!created.Succeeded)
            throw new AuthException(StatusCodes.Status400BadRequest,
                "No se pudo crear la cuenta.", DescribeErrors(created));

        var roled = await _users.AddToRoleAsync(user, nameof(UserRole.Citizen));
        if (!roled.Succeeded)
            throw new AuthException(StatusCodes.Status400BadRequest,
                "No se pudo asignar el rol.", DescribeErrors(roled));

        await tx.CommitAsync(ct);

        return await IssueForUserAsync(user, nameof(UserRole.Citizen), ct);
    }

    public async Task RequestGuestCodeAsync(RequestPhoneCodeRequest request, CancellationToken ct = default)
        => await _verification.RequestCodeAsync(VerificationChannel.Phone, request.Phone, ct);

    public async Task<AuthResponse> VerifyGuestPhoneAsync(
        VerifyPhoneCodeRequest request, CancellationToken ct = default)
    {
        await _verification.VerifyAsync(VerificationChannel.Phone, request.Phone, request.Code, ct);
        return BuildGuest(phone: request.Phone.Trim());
    }

    public async Task RequestRegisterCodeAsync(
        RequestEmailCodeRequest request, CancellationToken ct = default)
    {
        // Falla temprano (y no gasta un código) si el email ya está registrado.
        if (await _users.FindByEmailAsync(request.Email) is not null)
            throw new AuthException(StatusCodes.Status409Conflict, "Ese email ya está registrado.");

        await _verification.RequestCodeAsync(VerificationChannel.Email, request.Email, ct);
    }

    public async Task<AuthResponse> VerifyRegistrationAsync(
        VerifyRegistrationRequest request, CancellationToken ct = default)
    {
        await _verification.VerifyAsync(VerificationChannel.Email, request.Email, request.Code, ct);
        return await CreateCitizenAsync(
            request.Email, request.Password, request.DisplayName, request.Zone,
            emailConfirmed: true, ct);
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct = default)
    {
        var user = await _users.FindByEmailAsync(request.Email);
        if (user is null || !await _users.CheckPasswordAsync(user, request.Password))
            throw new AuthException(StatusCodes.Status401Unauthorized, "Credenciales inválidas.");

        var role = await ResolveRoleAsync(user);
        return await IssueForUserAsync(user, role, ct);
    }

    public async Task<AuthResponse> RefreshAsync(RefreshRequest request, CancellationToken ct = default)
    {
        var hash = _tokens.HashRefreshToken(request.RefreshToken);
        var stored = await _db.RefreshTokens.FirstOrDefaultAsync(t => t.TokenHash == hash, ct);

        if (stored is null || !stored.IsActive)
            throw new AuthException(StatusCodes.Status401Unauthorized, "Refresh token inválido o expirado.");

        var user = await _users.FindByIdAsync(stored.UserId)
            ?? throw new AuthException(StatusCodes.Status401Unauthorized, "Refresh token inválido o expirado.");

        // Rotación: revoca el token usado y emite un par nuevo.
        var role = await ResolveRoleAsync(user);
        var response = await IssueForUserAsync(user, role, ct, replaces: stored);
        return response;
    }

    public async Task ForgotPasswordAsync(ForgotPasswordRequest request, CancellationToken ct = default)
    {
        // Nunca revelar si el email existe.
        var user = await _users.FindByEmailAsync(request.Email);
        if (user is null)
            return;

        var token = await _users.GeneratePasswordResetTokenAsync(user);
        await _email.SendPasswordResetAsync(request.Email, token, ct);
    }

    public async Task ResetPasswordAsync(ResetPasswordRequest request, CancellationToken ct = default)
    {
        var user = await _users.FindByEmailAsync(request.Email);
        if (user is null)
            throw new AuthException(StatusCodes.Status400BadRequest, "No se pudo restablecer la contraseña.");

        var result = await _users.ResetPasswordAsync(user, request.Token, request.NewPassword);
        if (!result.Succeeded)
            throw new AuthException(StatusCodes.Status400BadRequest,
                "No se pudo restablecer la contraseña.", DescribeErrors(result));
    }

    private async Task<AuthResponse> IssueForUserAsync(
        User user, string role, CancellationToken ct, RefreshToken? replaces = null)
    {
        // El tenant sale del propio usuario (no del claim del caller): un refresh token robado
        // cross-tenant emite el tenant del dueño del token, nunca el del atacante.
        var (access, expiresAt) = _tokens.CreateAccessToken(
            user.Id, user.Email, role, user.TenantId, TimeSpan.FromMinutes(_jwt.AccessTokenMinutes));

        var (rawRefresh, refreshHash) = _tokens.CreateRefreshToken();

        if (replaces is not null)
        {
            replaces.RevokedAtUtc = DateTime.UtcNow;
            replaces.ReplacedByTokenHash = refreshHash;
        }

        _db.RefreshTokens.Add(new RefreshToken
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            TokenHash = refreshHash,
            CreatedAtUtc = DateTime.UtcNow,
            ExpiresAtUtc = DateTime.UtcNow.AddDays(_jwt.RefreshTokenDays),
        });
        await _db.SaveChangesAsync(ct);

        var summary = new UserSummaryDto(user.Id, user.Email ?? string.Empty, user.DisplayName, role);
        return new AuthResponse(access, rawRefresh, expiresAt, summary);
    }

    private async Task<string> ResolveRoleAsync(User user)
    {
        // La fuente de verdad es AspNetUserRoles, nunca User.Role.
        var roles = await _users.GetRolesAsync(user);
        if (roles.Contains(nameof(UserRole.Authority))) return nameof(UserRole.Authority);
        if (roles.Contains(nameof(UserRole.Citizen))) return nameof(UserRole.Citizen);
        return nameof(UserRole.Anonymous);
    }

    private static string DescribeErrors(IdentityResult result)
        => string.Join("; ", result.Errors.Select(e => e.Description));
}
