using System.ComponentModel.DataAnnotations;
using Habita.API.Models.Enums;

namespace Habita.API.DTOs.Alerts;

// Cuerpo de PUT /api/alerts/{id}/status (solo autoridad). InternalNote es obligatorio al
// resolver (nota interna) o marcar como falsa (motivo); ambos se guardan en AlertStatusLog.
public record ChangeStatusRequest(
    [Required] AlertStatus Status,
    [MaxLength(1000)] string? InternalNote) : IValidatableObject
{
    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if ((Status == AlertStatus.Resolved || Status == AlertStatus.False)
            && string.IsNullOrWhiteSpace(InternalNote))
        {
            var label = Status == AlertStatus.Resolved
                ? "una nota interna"
                : "el motivo";
            yield return new ValidationResult(
                $"Cambiar a {Status} requiere {label}.",
                new[] { nameof(InternalNote) });
        }
    }
}
