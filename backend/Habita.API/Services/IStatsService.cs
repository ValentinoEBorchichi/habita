using Habita.API.DTOs.Stats;
using Habita.API.Models.Enums;

namespace Habita.API.Services;

/// <summary>Authority analytics over the Alerts table (agt.md §11, Authority only). Read-only aggregation.</summary>
public interface IStatsService
{
    Task<StatsSummaryDto> GetSummaryAsync(StatsPeriod period, CancellationToken ct = default);
    Task<IReadOnlyList<HeatmapPointDto>> GetHeatmapAsync(StatsPeriod period, CancellationToken ct = default);
    Task<IReadOnlyList<CategoryCountDto>> GetByCategoryAsync(StatsPeriod period, CancellationToken ct = default);

    /// <summary>Generates the period report as a PDF (QuestPDF) — summary, status, alert table, by-category.</summary>
    Task<byte[]> ExportPdfAsync(StatsPeriod period, CancellationToken ct = default);
}
