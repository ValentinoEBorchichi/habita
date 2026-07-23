using Habita.API.Models.Enums;

namespace Habita.API.Models;

public class Notification
{
    public Guid Id { get; set; }

    public string UserId { get; set; } = string.Empty;
    public User User { get; set; } = null!;

    public NotificationType Type { get; set; }

    public Guid? ReportId { get; set; }
    public Report? Report { get; set; }

    public string Title { get; set; } = string.Empty;
    public string Body { get; set; } = string.Empty;

    public bool Read { get; set; }
    public DateTime CreatedAt { get; set; }
}
