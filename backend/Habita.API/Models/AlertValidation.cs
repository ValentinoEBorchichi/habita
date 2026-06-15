using Habita.API.Models.Enums;

namespace Habita.API.Models;

public class AlertValidation
{
    public Guid Id { get; set; }

    public Guid AlertId { get; set; }
    public Alert Alert { get; set; } = null!;

    public string UserId { get; set; } = string.Empty;
    public User User { get; set; } = null!;

    public ValidationVote Vote { get; set; }
    public DateTime CreatedAt { get; set; }
}
