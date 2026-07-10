using System.ComponentModel.DataAnnotations;
using Habita.API.Models.Enums;

namespace Habita.API.DTOs.Alerts;

// Cuerpo de POST /api/alerts. Cualquier token (incluido anónimo) puede crear una alerta.
// El texto libre de la categoría "Otro" va en Description.
public record CreateAlertRequest(
    [Required] int CategoryId,
    [Required] Priority Priority,
    [Required, Range(-90, 90)] double Latitude,
    [Required, Range(-180, 180)] double Longitude,
    [Required, MaxLength(300)] string Address,
    [MaxLength(1000)] string? Description,
    [MaxLength(500)] string? PhotoUrl,
    int? OrganizationId);
