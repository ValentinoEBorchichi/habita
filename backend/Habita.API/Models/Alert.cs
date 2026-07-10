using Habita.API.Models.Enums;

namespace Habita.API.Models;

public class Alert
{
    public Guid Id { get; set; }

    // Nullable: los reportantes invitados no tienen fila en AspNetUsers, así que sus alertas se
    // guardan con reporter null. Los reportantes registrados siempre lo tienen.
    public string? ReporterId { get; set; }
    public User? Reporter { get; set; }

    // El sujeto del JWT invitado (id sintético) cuando el creador es anónimo; null si es registrado.
    // No es FK. Permite que un invitado borre su propia alerta durante la sesión comparando el token.
    public string? AnonymousReporterId { get; set; }

    public int CategoryId { get; set; }
    public FaunaCategory Category { get; set; } = null!;

    // Opcional: organismo al que se deriva la alerta (se usa más adelante).
    public int? OrganizationId { get; set; }
    public Organization? Organization { get; set; }

    public Priority Priority { get; set; }
    public AlertStatus Status { get; set; } = AlertStatus.Pending;

    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public string Address { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? PhotoUrl { get; set; }

    public int ConfirmationsCount { get; set; }
    public int FalseCount { get; set; }

    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    public ICollection<AlertValidation> Validations { get; set; } = new List<AlertValidation>();
    public ICollection<AlertFollow> Follows { get; set; } = new List<AlertFollow>();
    public ICollection<AlertStatusLog> StatusLogs { get; set; } = new List<AlertStatusLog>();
}
