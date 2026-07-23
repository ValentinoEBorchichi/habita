using Habita.API.Models.Enums;

namespace Habita.API.DTOs.Reports;

// Filtros de la query para GET /api/reports (todos opcionales). Radius solo aplica cuando están
// Lat y Lng; en ese caso los resultados traen distancia y se ordenan de más cercano primero.
public record ReportFilters
{
    public double? Lat { get; init; }
    public double? Lng { get; init; }

    // Radio de búsqueda en kilómetros (coincide con el parámetro `radius` del cliente).
    public double? Radius { get; init; }

    public int? CategoryId { get; init; }
    public Priority? Priority { get; init; }
    public ReportStatus? Status { get; init; }

    // Número de página (base 1) para el listado paginado. Por defecto 1.
    public int? Page { get; init; }

    // Tamaño de página del listado paginado. El servicio lo acota a 1..100; por defecto 20.
    public int? PageSize { get; init; }
}
