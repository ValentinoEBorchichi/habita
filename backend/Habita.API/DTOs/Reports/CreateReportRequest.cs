using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using Habita.API.Models.Enums;

namespace Habita.API.DTOs.Reports;

// Cuerpo de POST /api/reports. Cualquier token (incluido anónimo) puede crear un reporte.
// El texto libre de la categoría "Otro" va en Description.
// Metadata: campo aditivo (opcional), genérico por diseño (Bloque D) — antes del Bloque D
// estaba tipado directo a FaunaReportMetadata, lo que forzaba a CUALQUIER módulo al shape de
// Fauna (un campo de otro módulo se perdía en silencio al bindear). Ahora es JSON crudo: el
// servidor no valida su forma interna, solo lo persiste tal cual en Reports.Metadata (jsonb).
// El shape esperado de cada módulo vive documentado en Models/Metadata/*ReportMetadata.
public record CreateReportRequest(
    [Required] int CategoryId,
    [Required] Priority Priority,
    [Required, Range(-90, 90)] double Latitude,
    [Required, Range(-180, 180)] double Longitude,
    [Required, MaxLength(300)] string Address,
    [MaxLength(1000)] string? Description,
    [MaxLength(500)] string? PhotoUrl,
    int? OrganizationId,
    JsonElement? Metadata = null) : IValidatableObject
{
    // [EnumDataType] NO alcanza acá: cuando el valor ya llegó deserializado como Priority (no
    // como string a parsear), EnumDataTypeAttribute.IsValid da por válido cualquier valor del
    // tipo sin chequear que sea un miembro nombrado — así fue como "priority": 3 (fuera de
    // Low=0/Medium=1/High=2) se coló hasta el servicio y terminó guardado como "3" en la base.
    // Enum.IsDefined sí hace ese chequeo.
    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (!Enum.IsDefined(typeof(Priority), Priority))
            yield return new ValidationResult(
                "Priority no es un valor válido (Low, Medium o High).",
                new[] { nameof(Priority) });
    }
}
