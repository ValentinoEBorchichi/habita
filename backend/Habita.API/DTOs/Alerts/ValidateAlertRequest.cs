using System.ComponentModel.DataAnnotations;
using Habita.API.Models.Enums;

namespace Habita.API.DTOs.Alerts;

/// <summary>Body for POST /api/alerts/{id}/validate. Citizen only, one vote per alert.</summary>
public record ValidateAlertRequest([property: Required] ValidationVote Vote);
