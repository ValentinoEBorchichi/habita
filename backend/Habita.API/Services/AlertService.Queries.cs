using Habita.API.DTOs.Alerts;
using Habita.API.DTOs.Common;
using Habita.API.Models;
using Habita.API.Models.Enums;
using Microsoft.EntityFrameworkCore;

namespace Habita.API.Services;

// Lado de lectura de AlertService: listados, detalle, mías/seguidas y utilidades geográficas.
public partial class AlertService
{
    public async Task<IReadOnlyList<AlertListItemDto>> ListAsync(
        AlertFilters filters, string callerId, CancellationToken ct = default)
    {
        var query = _db.Alerts.AsNoTracking().Include(a => a.Category)
            .Where(a => a.Status != AlertStatus.Cancelled);

        if (filters.CategoryId is int categoryId)
            query = query.Where(a => a.CategoryId == categoryId);
        if (filters.Priority is Priority priority)
            query = query.Where(a => a.Priority == priority);
        if (filters.Status is AlertStatus status)
            query = query.Where(a => a.Status == status);

        var hasGeo = filters.Lat is double && filters.Lng is double;
        if (hasGeo && filters.Radius is double radiusKm)
        {
            var (lat, lng) = (filters.Lat!.Value, filters.Lng!.Value);
            var (dLat, dLng) = GeoDistance.BoundingDeltas(lat, radiusKm);
            query = query.Where(a =>
                a.Latitude >= lat - dLat && a.Latitude <= lat + dLat &&
                a.Longitude >= lng - dLng && a.Longitude <= lng + dLng);
        }

        var alerts = await query.OrderByDescending(a => a.CreatedAt).ToListAsync(ct);
        var follows = await LoadFollowSetAsync(alerts.Select(a => a.Id), callerId, ct);

        var items = alerts.Select(a => new
        {
            Alert = a,
            Distance = hasGeo
                ? GeoDistance.Meters(filters.Lat!.Value, filters.Lng!.Value, a.Latitude, a.Longitude)
                : (double?)null,
        });

        // Filtro exacto por radio + orden de más cercano primero cuando hay geo.
        if (hasGeo && filters.Radius is double radiusKm2)
            items = items.Where(x => x.Distance <= radiusKm2 * 1000);
        if (hasGeo)
            items = items.OrderBy(x => x.Distance);

        return items
            .Select(x => AlertMapper.ToListItem(x.Alert, callerId, follows.Contains(x.Alert.Id), x.Distance))
            .ToList();
    }

    // Valores por defecto y límites de paginación para ListPagedAsync.
    private const int DefaultPageSize = 20;
    private const int MaxPageSize = 100;

    public async Task<PagedResult<AlertListItemDto>> ListPagedAsync(
        AlertFilters filters, string callerId, CancellationToken ct = default)
    {
        var page = filters.Page is int p && p > 0 ? p : 1;
        var size = filters.PageSize is int s && s > 0 ? Math.Min(s, MaxPageSize) : DefaultPageSize;

        var query = _db.Alerts.AsNoTracking().Include(a => a.Category)
            .Where(a => a.Status != AlertStatus.Cancelled);

        if (filters.CategoryId is int categoryId)
            query = query.Where(a => a.CategoryId == categoryId);
        if (filters.Priority is Priority priority)
            query = query.Where(a => a.Priority == priority);
        if (filters.Status is AlertStatus status)
            query = query.Where(a => a.Status == status);

        // Conteo total para la metadata y luego la porción de la página; ambos resueltos en la base.
        var total = await query.CountAsync(ct);

        var alerts = await query
            // Id como desempate estable para que Skip/Take no repita ni saltee filas si empata CreatedAt.
            .OrderByDescending(a => a.CreatedAt)
            .ThenByDescending(a => a.Id)
            .Skip((page - 1) * size)
            .Take(size)
            .ToListAsync(ct);

        var follows = await LoadFollowSetAsync(alerts.Select(a => a.Id), callerId, ct);
        var items = alerts
            .Select(a => AlertMapper.ToListItem(a, callerId, follows.Contains(a.Id), distanceMeters: null))
            .ToList();

        var totalPages = (int)Math.Ceiling(total / (double)size);
        return new PagedResult<AlertListItemDto>(items, total, page, size, totalPages);
    }

    public async Task<AlertDetailDto?> GetByIdAsync(
        Guid id, string callerId, bool callerIsAuthority, CancellationToken ct = default)
    {
        var alert = await _db.Alerts.AsNoTracking()
            .Include(a => a.Category)
            .Include(a => a.Reporter)
            .FirstOrDefaultAsync(a => a.Id == id && a.Status != AlertStatus.Cancelled, ct);
        if (alert is null)
            return null;

        var isFollowing = await IsFollowingAsync(id, callerId, ct);
        var hasValidated = !string.IsNullOrEmpty(callerId)
            && await _db.AlertValidations.AnyAsync(v => v.AlertId == id && v.UserId == callerId, ct);
        return AlertMapper.ToDetail(
            alert, callerId, callerIsAuthority, isFollowing, hasValidated, distanceMeters: null);
    }

    public async Task<IReadOnlyList<AlertListItemDto>> MineAsync(string callerId, CancellationToken ct = default)
    {
        var alerts = await _db.Alerts.AsNoTracking().Include(a => a.Category)
            .Where(a => a.ReporterId == callerId && a.Status != AlertStatus.Cancelled)
            .OrderByDescending(a => a.CreatedAt)
            .ToListAsync(ct);
        var follows = await LoadFollowSetAsync(alerts.Select(a => a.Id), callerId, ct);
        return alerts.Select(a => AlertMapper.ToListItem(a, callerId, follows.Contains(a.Id), null)).ToList();
    }

    public async Task<IReadOnlyList<AlertListItemDto>> FollowedAsync(string callerId, CancellationToken ct = default)
    {
        // Se incluye la alerta + su categoría ANTES de cualquier proyección: un Include después de
        // Select(f => f.Alert) lo ignora EF Core y deja Category en null (NRE en el mapper). El mapeo
        // corre en memoria para conservar el orden de los seguimientos.
        var follows = await _db.AlertFollows.AsNoTracking()
            .Where(f => f.UserId == callerId && f.Alert.Status != AlertStatus.Cancelled)
            .OrderByDescending(f => f.CreatedAt)
            .Include(f => f.Alert).ThenInclude(a => a.Category)
            .ToListAsync(ct);
        return follows
            .Select(f => AlertMapper.ToListItem(f.Alert, callerId, isFollowing: true, null))
            .ToList();
    }

    private Task<bool> IsFollowingAsync(Guid alertId, string userId, CancellationToken ct)
        => string.IsNullOrEmpty(userId)
            ? Task.FromResult(false)
            : _db.AlertFollows.AnyAsync(f => f.AlertId == alertId && f.UserId == userId, ct);

    private async Task<HashSet<Guid>> LoadFollowSetAsync(
        IEnumerable<Guid> alertIds, string userId, CancellationToken ct)
    {
        if (string.IsNullOrEmpty(userId))
            return new HashSet<Guid>();

        var ids = alertIds.ToList();
        var followed = await _db.AlertFollows
            .Where(f => f.UserId == userId && ids.Contains(f.AlertId))
            .Select(f => f.AlertId)
            .ToListAsync(ct);
        return followed.ToHashSet();
    }
}
