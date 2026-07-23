namespace Habita.API.Models.Metadata;

// Metadata específica del módulo Fauna (Bloque A). Viaja tipada por la API y se persiste
// serializada en la columna JSONB Reports.Metadata (ver ReportMetadataJson). Cada módulo
// futuro define su propio modelo fuerte (ej. Baches: tamaño del pozo) — nada de EAV.
public record FaunaReportMetadata
{
    // ¿El animal parece herido? Null = el reportante no lo indicó.
    public bool? AnimalSeemsInjured { get; init; }
}
