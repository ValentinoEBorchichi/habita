using Habita.API.Data;
using Habita.API.DTOs;
using Habita.API.DTOs.Users;
using Habita.API.Infrastructure;
using Habita.API.Models;
using Habita.API.Models.Enums;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Habita.API.Services;

public class UserService : IUserService
{
    private readonly UserManager<User> _users;
    private readonly AppDbContext _db;
    private readonly ITextSanitizer _sanitizer;

    public UserService(UserManager<User> users, AppDbContext db, ITextSanitizer sanitizer)
    {
        _users = users;
        _db = db;
        _sanitizer = sanitizer;
    }

    public async Task<UserMeDto> MeAsync(string userId, string role, CancellationToken ct = default)
    {
        if (role == nameof(UserRole.Anonymous))
            return new UserMeDto(
                userId, string.Empty, "Invitado", role,
                Zone: null, ReputationPoints: 0, AvatarUrl: null,
                NotificationRadiusMeters: 0, CreatedAt: default);

        var user = await _users.FindByIdAsync(userId)
            ?? throw AppException.NotFound("El usuario no existe.");
        return ToDto(user, role);
    }

    public async Task<UserMeDto> UpdateAsync(
        string userId, UpdateUserRequest request, CancellationToken ct = default)
    {
        var user = await _users.FindByIdAsync(userId)
            ?? throw AppException.NotFound("El usuario no existe.");

        // Los campos de texto libre se limpian (XSS almacenado); AvatarUrl es una URL de nuestro flujo de subida.
        if (request.DisplayName is not null) user.DisplayName = _sanitizer.Clean(request.DisplayName) ?? string.Empty;
        if (request.Zone is not null) user.Zone = _sanitizer.Clean(request.Zone);
        if (request.AvatarUrl is not null) user.AvatarUrl = request.AvatarUrl;
        if (request.NotificationRadiusMeters is int radius) user.NotificationRadiusMeters = radius;

        var result = await _users.UpdateAsync(user);
        if (!result.Succeeded)
            throw AppException.BadRequest(string.Join("; ", result.Errors.Select(e => e.Description)));

        var role = await ResolveRoleAsync(user);
        return ToDto(user, role);
    }

    public async Task RegisterPushTokenAsync(
        string userId, RegisterPushTokenRequest request, CancellationToken ct = default)
    {
        var existing = await _db.PushTokens.FirstOrDefaultAsync(p => p.FcmToken == request.FcmToken, ct);
        if (existing is not null)
        {
            existing.UserId = userId;
            existing.Platform = request.Platform;
        }
        else
        {
            _db.PushTokens.Add(new PushToken
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                FcmToken = request.FcmToken,
                Platform = request.Platform,
                CreatedAt = DateTime.UtcNow,
            });
        }
        await _db.SaveChangesAsync(ct);
    }

    private async Task<string> ResolveRoleAsync(User user)
    {
        var roles = await _users.GetRolesAsync(user);
        if (roles.Contains(nameof(UserRole.Authority))) return nameof(UserRole.Authority);
        if (roles.Contains(nameof(UserRole.Citizen))) return nameof(UserRole.Citizen);
        return nameof(UserRole.Anonymous);
    }

    private static UserMeDto ToDto(User user, string role)
        => new(
            user.Id, user.Email ?? string.Empty, user.DisplayName, role,
            user.Zone, user.ReputationPoints, user.AvatarUrl,
            user.NotificationRadiusMeters, user.CreatedAt);
}
