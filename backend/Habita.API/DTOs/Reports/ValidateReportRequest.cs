using System.ComponentModel.DataAnnotations;
using Habita.API.Models.Enums;

namespace Habita.API.DTOs.Reports;

// Cuerpo de POST /api/alerts/{id}/validate. Solo ciudadano, un voto por alerta.
public record ValidateReportRequest([Required] ValidationVote Vote);
