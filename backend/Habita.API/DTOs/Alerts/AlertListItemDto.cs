namespace Habita.API.DTOs.Alerts;

/// <summary>
/// Alert row for lists/map. Mirrors the client's AlertListItemDto (mobile/src/types/api.ts):
/// the category is flattened (Id + Name + IconKey) and Priority/Status are strings.
/// </summary>
public record AlertListItemDto(
    Guid Id,
    int CategoryId,
    string CategoryName,
    string CategoryIconKey,
    string Priority,
    string Status,
    double Latitude,
    double Longitude,
    string Address,
    string? Description,
    string? PhotoUrl,
    int ConfirmationsCount,
    int FalseCount,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    // Distance from the requesting user, only when lat/lng were sent. In meters.
    double? DistanceMeters,
    // Whether the current (Citizen) caller follows this alert.
    bool IsFollowing,
    // Whether the current caller reported this alert.
    bool IsMine);
