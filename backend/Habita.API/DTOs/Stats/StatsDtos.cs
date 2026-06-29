using Habita.API.Models.Enums;

namespace Habita.API.DTOs.Stats;

/// <summary>
/// Numeric summary for the authority stats screen (GET /api/stats/summary). Mirror of
/// mobile <c>StatsSummaryDto</c>. <see cref="ByStatus"/> is a point-in-time snapshot of
/// EVERY non-cancelled alert by current status; the rest are scoped to <see cref="Period"/>.
/// </summary>
public record StatsSummaryDto(
    StatsPeriod Period,
    int TotalActive,
    int Urgent,
    int ResolvedInPeriod,
    int NewInPeriod,
    StatusBreakdownDto ByStatus);

/// <summary>Current count of non-cancelled alerts grouped by status (snapshot, not period-scoped).</summary>
public record StatusBreakdownDto(
    int Pending,
    int Verified,
    int InProgress,
    int Resolved,
    int False);

/// <summary>A weighted point for the map heatmap (GET /api/stats/heatmap). Mirror of mobile <c>HeatmapPointDto</c>.</summary>
public record HeatmapPointDto(double Latitude, double Longitude, int Weight);

/// <summary>Alert count per fauna category (GET /api/stats/by-category). Mirror of mobile <c>CategoryCountDto</c>.</summary>
public record CategoryCountDto(int CategoryId, string CategoryName, string IconKey, int Count);
