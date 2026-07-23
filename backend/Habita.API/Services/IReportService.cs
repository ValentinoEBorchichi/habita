using Habita.API.DTOs.Reports;
using Habita.API.DTOs.Common;
using Habita.API.Models.Enums;

namespace Habita.API.Services;

// Lógica de dominio de las alertas. callerId/callerRole vienen del JWT y definen los flags por
// fila (IsMine/IsFollowing/HasValidated) y las reglas de reputación/validación. Lanza AppException
// en errores de dominio (que se mapean a ProblemDetails).
public interface IReportService
{
    Task<IReadOnlyList<ReportListItemDto>> ListAsync(
        ReportFilters filters, string callerId, CancellationToken ct = default);

    // Listado paginado, más nuevas primero, calculado en la base (Skip/Take). Filtra por
    // categoría/prioridad/estado; la distancia geográfica no se aplica acá.
    Task<PagedResult<ReportListItemDto>> ListPagedAsync(
        ReportFilters filters, string callerId, CancellationToken ct = default);

    Task<ReportDetailDto?> GetByIdAsync(
        Guid id, string callerId, bool callerIsAuthority, CancellationToken ct = default);

    Task<ReportDetailDto> CreateAsync(
        CreateReportRequest request, string? reporterId, string? anonymousReporterId,
        CancellationToken ct = default);

    // Cancela (status → Cancelled) una alerta Pending sin actividad. La puede hacer una autoridad
    // o el dueño. 403 si no está permitido, 409 si ya tiene validaciones o no está Pending,
    // 404 si no existe o ya está cancelada.
    Task CancelAsync(Guid id, string callerId, bool callerIsAuthority, CancellationToken ct = default);

    Task<ReportDetailDto> ValidateAsync(
        Guid id, ValidateReportRequest request, string citizenId, CancellationToken ct = default);

    Task<ReportDetailDto> ChangeStatusAsync(
        Guid id, ChangeStatusRequest request, string authorityId, CancellationToken ct = default);

    Task FollowAsync(Guid id, string citizenId, CancellationToken ct = default);
    Task UnfollowAsync(Guid id, string citizenId, CancellationToken ct = default);

    Task<IReadOnlyList<ReportListItemDto>> MineAsync(string callerId, CancellationToken ct = default);
    Task<IReadOnlyList<ReportListItemDto>> FollowedAsync(string callerId, CancellationToken ct = default);
}
