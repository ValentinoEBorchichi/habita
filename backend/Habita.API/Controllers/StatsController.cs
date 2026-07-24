using Habita.API.DTOs.Stats;
using Habita.API.Models.Enums;
using Habita.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Habita.API.Controllers;

// Estadísticas de autoridad (estadísticas / PDF, solo autoridad).
[ApiController]
[Route("api/stats")]
[Authorize(Roles = "Authority")]
public class StatsController : ControllerBase
{
    private readonly IStatsService _stats;

    public StatsController(IStatsService stats) => _stats = stats;

    // Resumen numérico: activas / urgentes / resueltas (período) + foto completa por estado.
    [HttpGet("summary")]
    public async Task<ActionResult<StatsSummaryDto>> Summary(
        [FromQuery] string? period, CancellationToken ct)
        => Ok(await _stats.GetSummaryAsync(ParsePeriod(period), ct));

    // Puntos con peso (lat/lng/peso) para el mapa de calor.
    [HttpGet("heatmap")]
    public async Task<ActionResult<IReadOnlyList<HeatmapPointDto>>> Heatmap(
        [FromQuery] string? period, CancellationToken ct)
        => Ok(await _stats.GetHeatmapAsync(ParsePeriod(period), ct));

    // Conteo de alertas por categoría (de cualquier módulo) en el período.
    [HttpGet("by-category")]
    public async Task<ActionResult<IReadOnlyList<CategoryCountDto>>> ByCategory(
        [FromQuery] string? period, CancellationToken ct)
        => Ok(await _stats.GetByCategoryAsync(ParsePeriod(period), ct));

    // El reporte del período como PDF descargable.
    [HttpGet("export")]
    public async Task<IActionResult> Export([FromQuery] string? period, CancellationToken ct)
    {
        var p = ParsePeriod(period);
        var pdf = await _stats.ExportPdfAsync(p, ct);
        var filename = $"habita-stats-{p.ToString().ToLowerInvariant()}.pdf";
        return File(pdf, "application/pdf", filename);
    }

    // Parsea el query ?period= (week|month|year, sin distinguir mayúsculas); por defecto week.
    private static StatsPeriod ParsePeriod(string? period) =>
        Enum.TryParse<StatsPeriod>(period, ignoreCase: true, out var p) ? p : StatsPeriod.Week;
}
