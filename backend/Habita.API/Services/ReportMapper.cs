using Habita.API.DTOs.Reports;
using Habita.API.Models;
using Habita.API.Models.Enums;

namespace Habita.API.Services;

// Convierte entidades Report a sus DTOs con el contexto por fila del usuario que consulta.
internal static class ReportMapper
{
    public const string AnonymousReporterName = "Vecino anónimo";

    public static ReportListItemDto ToListItem(
        Report a, string callerId, bool isFollowing, double? distanceMeters)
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

    public static ReportDetailDto ToDetail(
        Report a, string callerId, bool callerIsAuthority, bool isFollowing, bool hasValidated,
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
            CanDelete(a, callerId, callerIsAuthority),
            ReportMetadataJson.TryDeserializeFauna(a.MetadataJson));

    private static bool IsMine(Report a, string callerId)
        => !string.IsNullOrEmpty(callerId) && a.ReporterId == callerId;

    // Si el usuario puede eliminar la alerta: una autoridad o el dueño (el reportante o el invitado
    // que la creó), Y la alerta sigue sin actividad (Pending, sin confirmaciones ni rechazos).
    // Refleja la misma validación de ReportService.CancelAsync.
    public static bool CanDelete(Report a, string callerId, bool callerIsAuthority)
    {
        var isOwner = !string.IsNullOrEmpty(callerId) &&
            (a.ReporterId == callerId || a.AnonymousReporterId == callerId);
        var eligible = a.Status == ReportStatus.Pending && a.ConfirmationsCount == 0 && a.FalseCount == 0;
        return (callerIsAuthority || isOwner) && eligible;
    }
}
