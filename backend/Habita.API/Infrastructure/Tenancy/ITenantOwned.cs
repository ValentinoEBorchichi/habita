namespace Habita.API.Infrastructure.Tenancy;

// Marca una entidad como perteneciente a un tenant (Bloque B). El TenantId lo estampa
// automáticamente AppDbContext.SaveChanges desde el ITenantProvider actual — el código de
// dominio nunca lo setea a mano, y el filtro global de EF nunca deja ver el de otro tenant.
public interface ITenantOwned
{
    int TenantId { get; set; }
}
