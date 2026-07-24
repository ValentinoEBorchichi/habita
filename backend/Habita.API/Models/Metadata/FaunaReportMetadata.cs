namespace Habita.API.Models.Metadata;

// Metadata específica del módulo Fauna (Bloque A). Shape documentado de lo que se espera en
// Reports.Metadata para una categoría de este módulo — desde Bloque D el wire es JSON genérico
// (ver ReportMetadataJson/CreateReportRequest.Metadata), este record ya no es el tipo del wire,
// es referencia para quien construya el cliente o lógica interna. Cada módulo define el suyo
// (ver BachesReportMetadata) — nada de EAV.
public record FaunaReportMetadata
{
    // ¿El animal parece herido? Null = el reportante no lo indicó.
    public bool? AnimalSeemsInjured { get; init; }
}
