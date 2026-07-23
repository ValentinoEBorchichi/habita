using Habita.API.Data;
using Habita.API.DTOs.Stats;
using Habita.API.Models.Enums;
using Microsoft.EntityFrameworkCore;

namespace Habita.API.Services;

// Estadísticas de autoridad. Todas las lecturas excluyen las alertas Cancelled.
// "Activa" = Pending | Verified | InProgress. El período es una ventana móvil (7/30/365 días);
// solo StatusBreakdownDto es una foto completa (no acotada al período).
public class StatsService : IStatsService
{
    private readonly AppDbContext _db;

    public StatsService(AppDbContext db) => _db = db;

    public async Task<StatsSummaryDto> GetSummaryAsync(StatsPeriod period, CancellationToken ct = default)
    {
        var since = PeriodStart(period, DateTime.UtcNow);

        // Métricas del período. "Activa" usa un OR en línea (no Contains sobre un enum) para que
        // se traduzca bien tanto en Npgsql como en el proveedor SQLite de los tests.
        var totalActive = await _db.Reports.CountAsync(
            a => a.Status == ReportStatus.Pending || a.Status == ReportStatus.Verified ||
                 a.Status == ReportStatus.InProgress, ct);
        var urgent = await _db.Reports.CountAsync(
            a => a.Priority == Priority.High &&
                 (a.Status == ReportStatus.Pending || a.Status == ReportStatus.Verified ||
                  a.Status == ReportStatus.InProgress), ct);
        var resolvedInPeriod = await _db.Reports.CountAsync(
            a => a.Status == ReportStatus.Resolved && a.UpdatedAt >= since, ct);
        var newInPeriod = await _db.Reports.CountAsync(
            a => a.Status != ReportStatus.Cancelled && a.CreatedAt >= since, ct);

        var byStatus = await GetStatusSnapshotAsync(ct);

        return new StatsSummaryDto(period, totalActive, urgent, resolvedInPeriod, newInPeriod, byStatus);
    }

    // Foto de TODAS las alertas no canceladas por estado actual (no acotada al período).
    private async Task<StatusBreakdownDto> GetStatusSnapshotAsync(CancellationToken ct)
    {
        var counts = await _db.Reports
            .Where(a => a.Status != ReportStatus.Cancelled)
            .GroupBy(a => a.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync(ct);
        var map = counts.ToDictionary(x => x.Status, x => x.Count);
        int Get(ReportStatus s) => map.TryGetValue(s, out var c) ? c : 0;
        return new StatusBreakdownDto(
            Get(ReportStatus.Pending), Get(ReportStatus.Verified), Get(ReportStatus.InProgress),
            Get(ReportStatus.Resolved), Get(ReportStatus.False));
    }

    public async Task<IReadOnlyList<CategoryCountDto>> GetByCategoryAsync(
        StatsPeriod period, CancellationToken ct = default)
    {
        var since = PeriodStart(period, DateTime.UtcNow);

        // Se agrupa por id en SQL y luego se resuelven nombres/íconos con un lookup (evita agrupar
        // por una propiedad de navegación y mantiene la traducción simple).
        var grouped = await _db.Reports
            .Where(a => a.Status != ReportStatus.Cancelled && a.CreatedAt >= since)
            .GroupBy(a => a.CategoryId)
            .Select(g => new { CategoryId = g.Key, Count = g.Count() })
            .ToListAsync(ct);

        var names = await _db.Categories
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

        // Alertas activas del período. Como el dataset es a escala de ciudad, se agrupa en memoria
        // por coordenada redondeada (~3 decimales ≈ 100 m) para que los reportes cercanos sumen calor.
        var coords = await _db.Reports
            .Where(a => a.CreatedAt >= since &&
                (a.Status == ReportStatus.Pending || a.Status == ReportStatus.Verified ||
                 a.Status == ReportStatus.InProgress))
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
        var rows = await _db.Reports.AsNoTracking()
            .Include(a => a.Category)
            .Where(a => a.Status != ReportStatus.Cancelled && a.CreatedAt >= since)
            .OrderByDescending(a => a.CreatedAt)
            .Take(200) // mantiene el reporte presentable; la tabla es una muestra del período
            .Select(a => new StatsReportRow(
                a.CreatedAt, a.Category.Name, a.Priority, a.Status, a.Address))
            .ToListAsync(ct);

        var data = new StatsReportData(period, DateTime.UtcNow, summary, byCategory, rows);
        return StatsReportDocument.Render(data);
    }

    // Inicio de la ventana móvil: últimos 7 / 30 / 365 días.
    private static DateTime PeriodStart(StatsPeriod period, DateTime now) => period switch
    {
        StatsPeriod.Week => now.AddDays(-7),
        StatsPeriod.Month => now.AddDays(-30),
        StatsPeriod.Year => now.AddDays(-365),
        _ => now.AddDays(-7),
    };
}
