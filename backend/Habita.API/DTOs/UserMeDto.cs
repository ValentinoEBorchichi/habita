namespace Habita.API.DTOs;

public record UserMeDto(
    string Id,
    string Email,
    string DisplayName,
    string Role,
    string? Zone,
    int ReputationPoints,
    string? AvatarUrl,
    int NotificationRadiusMeters,
    DateTime CreatedAt);
