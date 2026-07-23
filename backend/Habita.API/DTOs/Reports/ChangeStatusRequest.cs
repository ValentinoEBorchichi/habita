using System.ComponentModel.DataAnnotations;
using Habita.API.Models.Enums;

namespace Habita.API.DTOs.Reports;

// Cuerpo de PUT /api/reports/{id}/status (solo autoridad). InternalNote es obligatorio al
// resolver (nota interna) o marcar como falsa (motivo); ambos se guardan en ReportStatusLog.
public record ChangeStatusRequest(
    [Required] ReportStatus Status,
    [MaxLength(1000)] string? InternalNote) : IValidatableObject
{
    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if ((Status == ReportStatus.Resolved || Status == ReportStatus.False)
            && string.IsNullOrWhiteSpace(InternalNote))
        {
            var label = Status == ReportStatus.Resolved
                ? "una nota interna"
                : "el motivo";
            yield return new ValidationResult(
                $"Cambiar a {Status} requiere {label}.",
                new[] { nameof(InternalNote) });
        }
    }
}
