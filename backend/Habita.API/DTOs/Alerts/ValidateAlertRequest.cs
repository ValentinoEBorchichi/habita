using System.ComponentModel.DataAnnotations;
using Habita.API.Models.Enums;

namespace Habita.API.DTOs.Alerts;

// Cuerpo de POST /api/alerts/{id}/validate. Solo ciudadano, un voto por alerta.
public record ValidateAlertRequest([Required] ValidationVote Vote);
