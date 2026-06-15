using Habita.API.Models.Enums;

namespace Habita.API.Models;

public class AlertStatusLog
{
    public Guid Id { get; set; }

    public Guid AlertId { get; set; }
    public Alert Alert { get; set; } = null!;

    public string AuthorityId { get; set; } = string.Empty;
    public User Authority { get; set; } = null!;

    public AlertStatus NewStatus { get; set; }
    public string? InternalNote { get; set; }
    public DateTime CreatedAt { get; set; }
}
