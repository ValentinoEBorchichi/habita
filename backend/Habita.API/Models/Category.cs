using Habita.API.Infrastructure.Tenancy;

namespace Habita.API.Models;

// Ex-FaunaCategory (Bloque A): pertenece a un Module (Fauna es el primero) y a un Tenant
// (Bloque B: cada municipio cura su propio catálogo de categorías).
public class Category : ITenantOwned
{
    public int Id { get; set; }
    public int TenantId { get; set; }
    public int ModuleId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;

    // Nombre del ícono de Lucide (ej. "bird"); el cliente lo mapea en constants/icons.ts.
    public string IconKey { get; set; } = string.Empty;
    public int DisplayOrder { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; }

    public Module Module { get; set; } = null!;
    public ICollection<Report> Reports { get; set; } = new List<Report>();
}
