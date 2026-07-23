using Habita.API.Models.Enums;

namespace Habita.API.Models;

public class ReportStatusLog
{
    public Guid Id { get; set; }

    public Guid ReportId { get; set; }
    public Report Report { get; set; } = null!;

    // Null en el registro inicial de "creada" (evento del sistema, no acción de una autoridad;
    // el reportante puede ser invitado sin fila en Users). En los cambios de estado lleva la autoridad.
    public string? AuthorityId { get; set; }
    public User? Authority { get; set; }

    public ReportStatus NewStatus { get; set; }
    public string? InternalNote { get; set; }
    public DateTime CreatedAt { get; set; }
}
