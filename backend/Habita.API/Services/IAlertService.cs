using Habita.API.DTOs.Alerts;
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

    Task<AlertDetailDto?> GetByIdAsync(Guid id, string callerId, CancellationToken ct = default);

    Task<AlertDetailDto> CreateAsync(
        CreateAlertRequest request, string? reporterId, CancellationToken ct = default);

    Task<AlertDetailDto> ValidateAsync(
        Guid id, ValidateAlertRequest request, string citizenId, CancellationToken ct = default);

    Task<AlertDetailDto> ChangeStatusAsync(
        Guid id, ChangeStatusRequest request, string authorityId, CancellationToken ct = default);

    Task FollowAsync(Guid id, string citizenId, CancellationToken ct = default);
    Task UnfollowAsync(Guid id, string citizenId, CancellationToken ct = default);

    Task<IReadOnlyList<AlertListItemDto>> MineAsync(string callerId, CancellationToken ct = default);
    Task<IReadOnlyList<AlertListItemDto>> FollowedAsync(string callerId, CancellationToken ct = default);
}
