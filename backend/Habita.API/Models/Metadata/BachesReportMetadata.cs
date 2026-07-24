namespace Habita.API.Models.Metadata;

// Metadata específica del módulo Baches (Bloque D). Shape documentado de lo que se espera en
// Reports.Metadata para una categoría de este módulo — el servidor no la valida ni la fuerza
// (ver ReportMetadataJson), esto es referencia para quien construya el cliente o lógica interna.
public record BachesReportMetadata
{
    // ¿El bache corta el carril por completo (impide circular)? Null = no indicado.
    public bool? BlocksLane { get; init; }

    // Tamaño aproximado (diámetro/ancho) en centímetros, a ojo del reportante.
    public int? EstimatedSizeCm { get; init; }

    // ¿Está en una arteria principal (mucho tránsito) o en una calle secundaria?
    public bool? IsMainRoad { get; init; }
}
