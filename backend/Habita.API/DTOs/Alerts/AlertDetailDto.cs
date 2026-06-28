namespace Habita.API.DTOs.Alerts;

/// <summary>
/// Full alert for the detail view. Mirrors the client's AlertDetailDto, which extends
/// AlertListItemDto with reporter info + whether the caller already validated. The reporter
/// is shown as "Vecino anónimo" with 0 reputation when the alert was created by a guest.
/// </summary>
public record AlertDetailDto(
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
    double? DistanceMeters,
    bool IsFollowing,
    bool IsMine,
    string ReporterId,
    string ReporterDisplayName,
    int ReporterReputation,
    bool HasValidated,
    // True when the caller may soft-delete this alert: they own it (Citizen reporter or the guest
    // who created it) or they're an Authority, AND it's still Pending with no validations.
    bool CanDelete);
