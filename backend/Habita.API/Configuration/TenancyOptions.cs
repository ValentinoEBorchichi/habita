namespace Habita.API.Configuration;

// Configuración de multi-tenancy (Bloque B). Sección "Tenancy" de appsettings.
public class TenancyOptions
{
    public const string SectionName = "Tenancy";

    // Tenant al que caen los guests y los registros nuevos mientras no exista resolución por
    // subdominio/app-build (backlog). Por defecto Tenant #1 (Resistencia). Al arrancar se valida
    // que exista en la base (fail-fast).
    public int DefaultTenantId { get; set; } = 1;
}
