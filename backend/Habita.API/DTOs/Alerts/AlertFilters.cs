using Habita.API.Models.Enums;

namespace Habita.API.DTOs.Alerts;

/// <summary>
/// Query filters for GET /api/alerts (all optional). <see cref="RadiusKm"/> only applies
/// when both <see cref="Lat"/> and <see cref="Lng"/> are present; results then carry a
/// distance and are ordered nearest-first.
/// </summary>
public record AlertFilters
{
    public double? Lat { get; init; }
    public double? Lng { get; init; }

    /// <summary>Search radius in kilometers (matches the client's `radius` param).</summary>
    public double? Radius { get; init; }

    public int? CategoryId { get; init; }
    public Priority? Priority { get; init; }
    public AlertStatus? Status { get; init; }
}
