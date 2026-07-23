namespace Habita.API.Models;

// Tenant = municipio/cliente de la plataforma SaaS (Bloque B). Cada tenant tiene su instancia
// lógica; sus datos (reportes, categorías, organismos, usuarios) están aislados del resto por
// un filtro global de EF Core. Raíz de la jerarquía de tenancy — no lleva TenantId.
public class Tenant
{
    // Tenant sembrado por defecto (Resistencia/UTN). Los guests y registros nuevos caen acá
    // hasta que exista resolución de tenant por subdominio/app-build (backlog). Config real:
    // TenancyOptions.DefaultTenantId, que por defecto vale esto.
    public const int DefaultId = 1;

    public int Id { get; set; }

    // Slug único y estable (ej. "resistencia"); clave programática, no user-facing.
    public string Slug { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; }
}
