using Habita.API.DTOs;
using Habita.API.DTOs.Users;

namespace Habita.API.Services;

/// <summary>Profile reads/writes and push-token registration for the current user.</summary>
public interface IUserService
{
    /// <summary>Current profile. Anonymous tokens get a synthetic profile (no DB row).</summary>
    Task<UserMeDto> MeAsync(string userId, string role, CancellationToken ct = default);

    /// <summary>Patch the current profile. Throws if the user has no DB row.</summary>
    Task<UserMeDto> UpdateAsync(string userId, UpdateUserRequest request, CancellationToken ct = default);

    /// <summary>Upsert the caller's FCM push token (unique by token).</summary>
    Task RegisterPushTokenAsync(string userId, RegisterPushTokenRequest request, CancellationToken ct = default);
}
