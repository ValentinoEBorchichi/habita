using System.ComponentModel.DataAnnotations;
using Habita.API.Models.Enums;

namespace Habita.API.DTOs.Alerts;

/// <summary>
/// Body for POST /api/alerts. Any token (incl. anonymous) may create an alert.
/// The free-text of the "Otro" category goes into <see cref="Description"/>.
/// </summary>
public record CreateAlertRequest(
    [property: Required] int CategoryId,
    [property: Required] Priority Priority,
    [property: Required, Range(-90, 90)] double Latitude,
    [property: Required, Range(-180, 180)] double Longitude,
    [property: Required, MaxLength(300)] string Address,
    [property: MaxLength(1000)] string? Description,
    [property: MaxLength(500)] string? PhotoUrl,
    int? OrganizationId);
