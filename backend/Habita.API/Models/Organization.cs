using Habita.API.Models.Enums;

namespace Habita.API.Models;

public class Organization
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public OrganizationType Type { get; set; }
    public bool IsActive { get; set; } = true;

    public ICollection<Alert> Alerts { get; set; } = new List<Alert>();
}
