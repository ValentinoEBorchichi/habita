using System.ComponentModel.DataAnnotations;

namespace Habita.API.DTOs.Users;

/// <summary>
/// Body for PUT /api/users/me. All fields optional (patch semantics): only the
/// provided ones are updated. Anonymous tokens cannot edit a profile.
/// </summary>
public record UpdateUserRequest(
    [MaxLength(80)] string? DisplayName,
    [MaxLength(80)] string? Zone,
    [MaxLength(500)] string? AvatarUrl,
    [Range(100, 5000)] int? NotificationRadiusMeters);
