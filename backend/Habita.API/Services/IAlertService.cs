using Habita.API.DTOs.Alerts;
using Habita.API.DTOs.Common;
using Habita.API.Models.Enums;

namespace Habita.API.Services;

// Lógica de dominio de las alertas. callerId/callerRole vienen del JWT y definen los flags por
// fila (IsMine/IsFollowing/HasValidated) y las reglas de reputación/validación. Lanza AppException
// en errores de dominio (que se mapean a ProblemDetails).
public interface IAlertService
{
    Task<IReadOnlyList<AlertListItemDto>> ListAsync(
        AlertFilters filters, string callerId, CancellationToken ct = default);

    // Listado paginado, más nuevas primero, calculado en la base (Skip/Take). Filtra por
    // categoría/prioridad/estado; la distancia geográfica no se aplica acá.
    Task<PagedResult<AlertListItemDto>> ListPagedAsync(
        AlertFilters filters, string callerId, CancellationToken ct = default);

    Task<AlertDetailDto?> GetByIdAsync(
        Guid id, string callerId, bool callerIsAuthority, CancellationToken ct = default);

    Task<AlertDetailDto> CreateAsync(
        CreateAlertRequest request, string? reporterId, string? anonymousReporterId,
        CancellationToken ct = default);

    // Cancela (status → Cancelled) una alerta Pending sin actividad. La puede hacer una autoridad
    // o el dueño. 403 si no está permitido, 409 si ya tiene validaciones o no está Pending,
    // 404 si no existe o ya está cancelada.
    Task CancelAsync(Guid id, string callerId, bool callerIsAuthority, CancellationToken ct = default);

    Task<AlertDetailDto> ValidateAsync(
        Guid id, ValidateAlertRequest request, string citizenId, CancellationToken ct = default);

    Task<AlertDetailDto> ChangeStatusAsync(
        Guid id, ChangeStatusRequest request, string authorityId, CancellationToken ct = default);

    Task FollowAsync(Guid id, string citizenId, CancellationToken ct = default);
    Task UnfollowAsync(Guid id, string citizenId, CancellationToken ct = default);

    Task<IReadOnlyList<AlertListItemDto>> MineAsync(string callerId, CancellationToken ct = default);
    Task<IReadOnlyList<AlertListItemDto>> FollowedAsync(string callerId, CancellationToken ct = default);
}
