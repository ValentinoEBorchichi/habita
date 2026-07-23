using Habita.API.Infrastructure.Tenancy;
using Habita.API.Models.Enums;

namespace Habita.API.Models;

// Organismo derivable (Bloque B: propio de cada municipio/tenant).
public class Organization : ITenantOwned
{
    public int Id { get; set; }
    public int TenantId { get; set; }
    public string Name { get; set; } = string.Empty;
    public OrganizationType Type { get; set; }
    public bool IsActive { get; set; } = true;

    public ICollection<Report> Reports { get; set; } = new List<Report>();
}
