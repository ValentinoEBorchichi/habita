namespace Habita.API.Infrastructure.Tenancy;

// Provider de "modo sistema": sin request activo. Lo usan el DbSeeder, las migraciones de
// design-time y los tests que necesitan sembrar/ver datos de cualquier tenant. Desactiva el
// filtro global (IsSystem = true) — el estampado de TenantId queda a cargo del código que lo usa.
public sealed class SystemTenantProvider : ITenantProvider
{
    public int TenantId => 0;
    public bool IsSystem => true;
}
