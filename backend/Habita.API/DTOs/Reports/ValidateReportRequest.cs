using System.ComponentModel.DataAnnotations;
using Habita.API.Models.Enums;

namespace Habita.API.DTOs.Reports;

// Cuerpo de POST /api/reports/{id}/validate. Solo ciudadano, un voto por reporte.
public record ValidateReportRequest([Required] ValidationVote Vote);
