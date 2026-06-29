using Habita.API.Data;
using Habita.API.DTOs.Stats;
using Habita.API.Models.Enums;
using Microsoft.EntityFrameworkCore;

namespace Habita.API.Services;

/// <summary>
/// Authority analytics (agt.md §11). All reads exclude <see cref="AlertStatus.Cancelled"/>.
/// "Active" = Pending | Verified | InProgress. The period is a rolling window (7/30/365 days);
/// only <see cref="StatusBreakdownDto"/> is a full snapshot (not period-scoped, per Fase 9).
/// </summary>
public class StatsService : IStatsService
{
    private readonly AppDbContext _db;

    public StatsService(AppDbContext db) => _db = db;

    public async Task<StatsSummaryDto> GetSummaryAsync(StatsPeriod period, CancellationToken ct = default)
    {
        var since = PeriodStart(period, DateTime.UtcNow);

        // Period-scoped metrics. Active uses an inline OR predicate (not Contains over an enum)
        // so it translates cleanly on both Npgsql and the SQLite test provider.
        var totalActive = await _db.Alerts.CountAsync(
            a => a.Status == AlertStatus.Pending || a.Status == AlertStatus.Verified ||
                 a.Status == AlertStatus.InProgress, ct);
        var urgent = await _db.Alerts.CountAsync(
            a => a.Priority == Priority.High &&
                 (a.Status == AlertStatus.Pending || a.Status == AlertStatus.Verified ||
                  a.Status == AlertStatus.InProgress), ct);
        var resolvedInPeriod = await _db.Alerts.CountAsync(
            a => a.Status == AlertStatus.Resolved && a.UpdatedAt >= since, ct);
        var newInPeriod = await _db.Alerts.CountAsync(
            a => a.Status != AlertStatus.Cancelled && a.CreatedAt >= since, ct);

        var byStatus = await GetStatusSnapshotAsync(ct);

        return new StatsSummaryDto(period, totalActive, urgent, resolvedInPeriod, newInPeriod, byStatus);
    }

    /// <summary>Snapshot of ALL non-cancelled alerts by current status (not period-scoped, Fase 9).</summary>
    private async Task<StatusBreakdownDto> GetStatusSnapshotAsync(CancellationToken ct)
    {
        var counts = await _db.Alerts
            .Where(a => a.Status != AlertStatus.Cancelled)
            .GroupBy(a => a.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync(ct);
        var map = counts.ToDictionary(x => x.Status, x => x.Count);
        int Get(AlertStatus s) => map.TryGetValue(s, out var c) ? c : 0;
        return new StatusBreakdownDto(
            Get(AlertStatus.Pending), Get(AlertStatus.Verified), Get(AlertStatus.InProgress),
            Get(AlertStatus.Resolved), Get(AlertStatus.False));
    }

    public async Task<IReadOnlyList<CategoryCountDto>> GetByCategoryAsync(
        StatsPeriod period, CancellationToken ct = default)
    {
        var since = PeriodStart(period, DateTime.UtcNow);

        // Group by id in SQL, then resolve names/icons from a lookup (avoids grouping by a
        // navigation property — keeps the translation simple and provider-agnostic).
        var grouped = await _db.Alerts
            .Where(a => a.Status != AlertStatus.Cancelled && a.CreatedAt >= since)
            .GroupBy(a => a.CategoryId)
            .Select(g => new { CategoryId = g.Key, Count = g.Count() })
            .ToListAsync(ct);

        var names = await _db.FaunaCategories
            .Select(c => new { c.Id, c.Name, c.IconKey })
            .ToDictionaryAsync(c => c.Id, ct);

        return grouped
            .Select(g => new CategoryCountDto(
                g.CategoryId,
                names.TryGetValue(g.CategoryId, out var c) ? c.Name : "—",
                names.TryGetValue(g.CategoryId, out var ic) ? ic.IconKey : "paw-print",
                g.Count))
            .OrderByDescending(x => x.Count)
            .ToList();
    }

    public async Task<IReadOnlyList<HeatmapPointDto>> GetHeatmapAsync(
        StatsPeriod period, CancellationToken ct = default)
    {
        var since = PeriodStart(period, DateTime.UtcNow);

        // Active alerts in the period. City-scale dataset → group in memory by a rounded coord
        // (~3 decimals ≈ 100 m) so co-located reports build heat intensity. Move to SQL if it grows.
        var coords = await _db.Alerts
            .Where(a => a.CreatedAt >= since &&
                (a.Status == AlertStatus.Pending || a.Status == AlertStatus.Verified ||
                 a.Status == AlertStatus.InProgress))
            .Select(a => new { a.Latitude, a.Longitude })
            .ToListAsync(ct);

        return coords
            .GroupBy(c => (Lat: Math.Round(c.Latitude, 3), Lng: Math.Round(c.Longitude, 3)))
            .Select(g => new HeatmapPointDto(g.Key.Lat, g.Key.Lng, g.Count()))
            .ToList();
    }

    public async Task<byte[]> ExportPdfAsync(StatsPeriod period, CancellationToken ct = default)
    {
        var summary = await GetSummaryAsync(period, ct);
        var byCategory = await GetByCategoryAsync(period, ct);

        var since = PeriodStart(period, DateTime.UtcNow);
        var rows = await _db.Alerts.AsNoTracking()
            .Include(a => a.Category)
            .Where(a => a.Status != AlertStatus.Cancelled && a.CreatedAt >= since)
            .OrderByDescending(a => a.CreatedAt)
            .Take(200) // keep the report presentable; the table is a sample of the period
            .Select(a => new StatsReportRow(
                a.CreatedAt, a.Category.Name, a.Priority, a.Status, a.Address))
            .ToListAsync(ct);

        var data = new StatsReportData(period, DateTime.UtcNow, summary, byCategory, rows);
        return StatsReportDocument.Render(data);
    }

    /// <summary>Rolling window start: last 7 / 30 / 365 days.</summary>
    private static DateTime PeriodStart(StatsPeriod period, DateTime now) => period switch
    {
        StatsPeriod.Week => now.AddDays(-7),
        StatsPeriod.Month => now.AddDays(-30),
        StatsPeriod.Year => now.AddDays(-365),
        _ => now.AddDays(-7),
    };
}
