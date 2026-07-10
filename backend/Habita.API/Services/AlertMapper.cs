using Habita.API.DTOs.Alerts;
using Habita.API.Models;
using Habita.API.Models.Enums;

namespace Habita.API.Services;

// Convierte entidades Alert a sus DTOs con el contexto por fila del usuario que consulta.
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

    // Si el usuario puede eliminar la alerta: una autoridad o el dueño (el reportante o el invitado
    // que la creó), Y la alerta sigue sin actividad (Pending, sin confirmaciones ni rechazos).
    // Refleja la misma validación de AlertService.CancelAsync.
    public static bool CanDelete(Alert a, string callerId, bool callerIsAuthority)
    {
        var isOwner = !string.IsNullOrEmpty(callerId) &&
            (a.ReporterId == callerId || a.AnonymousReporterId == callerId);
        var eligible = a.Status == AlertStatus.Pending && a.ConfirmationsCount == 0 && a.FalseCount == 0;
        return (callerIsAuthority || isOwner) && eligible;
    }
}
