using Habita.API.DTOs.Alerts;
using Habita.API.Models;
using Habita.API.Models.Enums;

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
        Alert a, string callerId, bool callerIsAuthority, bool isFollowing, bool hasValidated,
        double? distanceMeters)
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
            hasValidated,
            CanDelete(a, callerId, callerIsAuthority));

    private static bool IsMine(Alert a, string callerId)
        => !string.IsNullOrEmpty(callerId) && a.ReporterId == callerId;

    /// <summary>
    /// Whether the caller may soft-delete the alert: an Authority, or the owner (the Citizen
    /// reporter or the guest who created it), AND the alert is still untouched (Pending, no
    /// confirmations, no rejects). Mirrors the guard in <see cref="AlertService.CancelAsync"/>.
    /// </summary>
    public static bool CanDelete(Alert a, string callerId, bool callerIsAuthority)
    {
        var isOwner = !string.IsNullOrEmpty(callerId) &&
            (a.ReporterId == callerId || a.AnonymousReporterId == callerId);
        var eligible = a.Status == AlertStatus.Pending && a.ConfirmationsCount == 0 && a.FalseCount == 0;
        return (callerIsAuthority || isOwner) && eligible;
    }
}
