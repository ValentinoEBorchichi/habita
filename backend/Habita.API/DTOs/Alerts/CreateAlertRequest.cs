using System.ComponentModel.DataAnnotations;
using Habita.API.Models.Enums;

namespace Habita.API.DTOs.Alerts;

/// <summary>
/// Body for POST /api/alerts. Any token (incl. anonymous) may create an alert.
/// The free-text of the "Otro" category goes into <see cref="Description"/>.
/// </summary>
public record CreateAlertRequest(
    [Required] int CategoryId,
    [Required] Priority Priority,
    [Required, Range(-90, 90)] double Latitude,
    [Required, Range(-180, 180)] double Longitude,
    [Required, MaxLength(300)] string Address,
    [MaxLength(1000)] string? Description,
    [MaxLength(500)] string? PhotoUrl,
    int? OrganizationId);
