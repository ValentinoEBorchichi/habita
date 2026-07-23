using Habita.API.Models.Enums;

namespace Habita.API.Models;

public class ReportValidation
{
    public Guid Id { get; set; }

    public Guid ReportId { get; set; }
    public Report Report { get; set; } = null!;

    public string UserId { get; set; } = string.Empty;
    public User User { get; set; } = null!;

    public ValidationVote Vote { get; set; }
    public DateTime CreatedAt { get; set; }
}
