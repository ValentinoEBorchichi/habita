using Habita.API.Models.Enums;

namespace Habita.API.Models;

public class AlertStatusLog
{
    public Guid Id { get; set; }

    public Guid AlertId { get; set; }
    public Alert Alert { get; set; } = null!;

    // Null for the initial "creada" entry (a system/creation event, not an authority action;
    // reporters may be guests with no Users row). Set to the acting authority on status changes.
    public string? AuthorityId { get; set; }
    public User? Authority { get; set; }

    public AlertStatus NewStatus { get; set; }
    public string? InternalNote { get; set; }
    public DateTime CreatedAt { get; set; }
}
