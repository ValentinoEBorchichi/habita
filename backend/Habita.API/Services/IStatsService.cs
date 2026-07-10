using Habita.API.DTOs.Stats;
using Habita.API.Models.Enums;

namespace Habita.API.Services;

// Estadísticas de autoridad sobre la tabla de alertas (solo autoridad). Agregación de solo lectura.
public interface IStatsService
{
    Task<StatsSummaryDto> GetSummaryAsync(StatsPeriod period, CancellationToken ct = default);
    Task<IReadOnlyList<HeatmapPointDto>> GetHeatmapAsync(StatsPeriod period, CancellationToken ct = default);
    Task<IReadOnlyList<CategoryCountDto>> GetByCategoryAsync(StatsPeriod period, CancellationToken ct = default);

    // Genera el reporte del período en PDF (QuestPDF): resumen, estados, tabla de alertas y por categoría.
    Task<byte[]> ExportPdfAsync(StatsPeriod period, CancellationToken ct = default);
}
