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
    private readonly JwtOptions _jwt;

    public AuthService(
        UserManager<User> users,
        AppDbContext db,
        ITokenService tokens,
        IEmailSender email,
        IOptions<JwtOptions> jwt)
    {
        _users = users;
        _db = db;
        _tokens = tokens;
        _email = email;
        _jwt = jwt.Value;
    }

    public Task<AuthResponse> CreateGuestAsync(CancellationToken ct = default)
    {
        // Anonymous tokens have no DB user and no refresh token. When it expires
        // (24h) the client simply requests another guest token.
        var guestId = Guid.NewGuid().ToString();
        var (access, expiresAt) = _tokens.CreateAccessToken(
            guestId, email: null, role: nameof(UserRole.Anonymous),
            TimeSpan.FromHours(_jwt.GuestTokenHours));

        var summary = new UserSummaryDto(guestId, string.Empty, "Invitado", nameof(UserRole.Anonymous));
        return Task.FromResult(new AuthResponse(access, null, expiresAt, summary));
    }

    public async Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken ct = default)
    {
        if (await _users.FindByEmailAsync(request.Email) is not null)
            throw new AuthException(StatusCodes.Status409Conflict, "Ese email ya está registrado.");

        var user = new User
        {
            UserName = request.Email,
            Email = request.Email,
            DisplayName = request.DisplayName,
            Zone = request.Zone,
            Role = UserRole.Citizen, // denormalized mirror, written in the same row.
            CreatedAt = DateTime.UtcNow,
        };

        // Mirror (User.Role) and source of truth (AspNetUserRoles) stay consistent
        // within a single transaction: if the role assignment fails, the user insert
        // is rolled back too.
        await using var tx = await _db.Database.BeginTransactionAsync(ct);

        var created = await _users.CreateAsync(user, request.Password);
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

        // Rotation: revoke the used token and issue a fresh pair.
        var role = await ResolveRoleAsync(user);
        var response = await IssueForUserAsync(user, role, ct, replaces: stored);
        return response;
    }

    public async Task ForgotPasswordAsync(ForgotPasswordRequest request, CancellationToken ct = default)
    {
        // Never reveal whether the email exists.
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
        var (access, expiresAt) = _tokens.CreateAccessToken(
            user.Id, user.Email, role, TimeSpan.FromMinutes(_jwt.AccessTokenMinutes));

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
        // Source of truth is AspNetUserRoles, never User.Role.
        var roles = await _users.GetRolesAsync(user);
        if (roles.Contains(nameof(UserRole.Authority))) return nameof(UserRole.Authority);
        if (roles.Contains(nameof(UserRole.Citizen))) return nameof(UserRole.Citizen);
        return nameof(UserRole.Anonymous);
    }

    private static string DescribeErrors(IdentityResult result)
        => string.Join("; ", result.Errors.Select(e => e.Description));
}
