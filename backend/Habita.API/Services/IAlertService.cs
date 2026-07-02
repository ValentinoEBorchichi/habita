using Habita.API.DTOs.Alerts;
using Habita.API.DTOs.Common;
using Habita.API.Models.Enums;

namespace Habita.API.Services;

/// <summary>
/// Alert domain logic (agt.md §11). The <paramref name="callerId"/> / <paramref name="callerRole"/>
/// come from the JWT and drive the per-row flags (IsMine/IsFollowing/HasValidated) and the
/// reputation/validation rules. Throws <see cref="Infrastructure.AppException"/> on domain errors
/// (mapped to ProblemDetails).
/// </summary>
public interface IAlertService
{
    Task<IReadOnlyList<AlertListItemDto>> ListAsync(
        AlertFilters filters, string callerId, CancellationToken ct = default);

    /// <summary>
    /// Paged listing ordered newest-first (CreatedAt desc, Id as a stable tiebreak). The slice is
    /// computed in the database (Skip/Take). Filters by category/priority/status; geo distance is
    /// not applied here (that ordering belongs to the map's non-paged <see cref="ListAsync"/>).
    /// </summary>
    Task<PagedResult<AlertListItemDto>> ListPagedAsync(
        AlertFilters filters, string callerId, CancellationToken ct = default);

    Task<AlertDetailDto?> GetByIdAsync(
        Guid id, string callerId, bool callerIsAuthority, CancellationToken ct = default);

    Task<AlertDetailDto> CreateAsync(
        CreateAlertRequest request, string? reporterId, string? anonymousReporterId,
        CancellationToken ct = default);

    /// <summary>
    /// Soft-deletes (status → Cancelled) an untouched Pending alert. Allowed for an Authority or
    /// the owner (Citizen reporter / guest creator matched by token). 403 if not allowed, 409 if
    /// the alert already has validations or isn't Pending, 404 if missing/already cancelled.
    /// </summary>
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
