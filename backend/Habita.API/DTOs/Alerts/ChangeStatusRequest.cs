using System.ComponentModel.DataAnnotations;
using Habita.API.Models.Enums;

namespace Habita.API.DTOs.Alerts;

/// <summary>
/// Body for PUT /api/alerts/{id}/status (Authority only). <see cref="InternalNote"/> is
/// mandatory when resolving (internal note) or marking false (reason); both persist to
/// <see cref="Models.AlertStatusLog.InternalNote"/>.
/// </summary>
public record ChangeStatusRequest(
    [property: Required] AlertStatus Status,
    [property: MaxLength(1000)] string? InternalNote) : IValidatableObject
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
