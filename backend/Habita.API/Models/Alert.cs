using Habita.API.Models.Enums;

namespace Habita.API.Models;

public class Alert
{
    public Guid Id { get; set; }

    // Nullable: anonymous (guest) reporters have no AspNetUsers row, so their
    // alerts are stored with a null reporter (Fase 5). Registered reporters always set it.
    public string? ReporterId { get; set; }
    public User? Reporter { get; set; }

    public int CategoryId { get; set; }
    public FaunaCategory Category { get; set; } = null!;

    // Optional: organism the alert is routed to (derivation, used later).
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
