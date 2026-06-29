using Habita.API.DTOs.Stats;
using Habita.API.Models.Enums;
using Habita.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Habita.API.Controllers;

/// <summary>Authority analytics (agt.md §9: Estadísticas / PDF = Authority only).</summary>
[ApiController]
[Route("api/stats")]
[Authorize(Roles = "Authority")]
public class StatsController : ControllerBase
{
    private readonly IStatsService _stats;

    public StatsController(IStatsService stats) => _stats = stats;

    /// <summary>Numeric summary: active / urgent / resolved (period) + full status snapshot.</summary>
    [HttpGet("summary")]
    public async Task<ActionResult<StatsSummaryDto>> Summary(
        [FromQuery] string? period, CancellationToken ct)
        => Ok(await _stats.GetSummaryAsync(ParsePeriod(period), ct));

    /// <summary>Weighted points (lat/lng/weight) for the map heatmap.</summary>
    [HttpGet("heatmap")]
    public async Task<ActionResult<IReadOnlyList<HeatmapPointDto>>> Heatmap(
        [FromQuery] string? period, CancellationToken ct)
        => Ok(await _stats.GetHeatmapAsync(ParsePeriod(period), ct));

    /// <summary>Alert count per fauna category in the period.</summary>
    [HttpGet("by-category")]
    public async Task<ActionResult<IReadOnlyList<CategoryCountDto>>> ByCategory(
        [FromQuery] string? period, CancellationToken ct)
        => Ok(await _stats.GetByCategoryAsync(ParsePeriod(period), ct));

    /// <summary>The period report as a downloadable PDF.</summary>
    [HttpGet("export")]
    public async Task<IActionResult> Export([FromQuery] string? period, CancellationToken ct)
    {
        var p = ParsePeriod(period);
        var pdf = await _stats.ExportPdfAsync(p, ct);
        var filename = $"habita-stats-{p.ToString().ToLowerInvariant()}.pdf";
        return File(pdf, "application/pdf", filename);
    }

    /// <summary>Parses the ?period= query (week|month|year, case-insensitive); defaults to week.</summary>
    private static StatsPeriod ParsePeriod(string? period) =>
        Enum.TryParse<StatsPeriod>(period, ignoreCase: true, out var p) ? p : StatsPeriod.Week;
}
