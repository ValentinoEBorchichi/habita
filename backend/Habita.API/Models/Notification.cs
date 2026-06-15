using Habita.API.Models.Enums;

namespace Habita.API.Models;

public class Notification
{
    public Guid Id { get; set; }

    public string UserId { get; set; } = string.Empty;
    public User User { get; set; } = null!;

    public NotificationType Type { get; set; }

    public Guid? AlertId { get; set; }
    public Alert? Alert { get; set; }

    public bool Read { get; set; }
    public DateTime CreatedAt { get; set; }
}
