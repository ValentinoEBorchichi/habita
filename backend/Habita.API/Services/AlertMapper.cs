using Habita.API.DTOs.Alerts;
using Habita.API.Models;

namespace Habita.API.Services;

/// <summary>Maps Alert entities to their DTOs with the caller's per-row context.</summary>
internal static class AlertMapper
{
    public const string AnonymousReporterName = "Vecino anónimo";

    public static AlertListItemDto ToListItem(
        Alert a, string callerId, bool isFollowing, double? distanceMeters)
        => new(
            a.Id,
            a.CategoryId,
            a.Category.Name,
            a.Category.IconKey,
            a.Priority.ToString(),
            a.Status.ToString(),
            a.Latitude,
            a.Longitude,
            a.Address,
            a.Description,
            a.PhotoUrl,
            a.ConfirmationsCount,
            a.FalseCount,
            a.CreatedAt,
            a.UpdatedAt,
            distanceMeters,
            isFollowing,
            IsMine(a, callerId));

    public static AlertDetailDto ToDetail(
        Alert a, string callerId, bool isFollowing, bool hasValidated, double? distanceMeters)
        => new(
            a.Id,
            a.CategoryId,
            a.Category.Name,
            a.Category.IconKey,
            a.Priority.ToString(),
            a.Status.ToString(),
            a.Latitude,
            a.Longitude,
            a.Address,
            a.Description,
            a.PhotoUrl,
            a.ConfirmationsCount,
            a.FalseCount,
            a.CreatedAt,
            a.UpdatedAt,
            distanceMeters,
            isFollowing,
            IsMine(a, callerId),
            a.ReporterId ?? string.Empty,
            a.Reporter?.DisplayName ?? AnonymousReporterName,
            a.Reporter?.ReputationPoints ?? 0,
            hasValidated);

    private static bool IsMine(Alert a, string callerId)
        => !string.IsNullOrEmpty(callerId) && a.ReporterId == callerId;
}
