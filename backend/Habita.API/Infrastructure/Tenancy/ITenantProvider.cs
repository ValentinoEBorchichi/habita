namespace Habita.API.Infrastructure.Tenancy;

// Resuelve el tenant del contexto actual (Bloque B). Lo consume AppDbContext para el filtro
// global y el estampado de TenantId en writes. Hay dos implementaciones:
//   - HttpContextTenantProvider (por request): lee el claim tenant_id del JWT.
//   - SystemTenantProvider: sin request (seeder, migraciones design-time, tests de sistema) —
//     IsSystem = true, sin filtro (ve todo). Es el ÚNICO modo que ve datos de todos los tenants.
public interface ITenantProvider
{
    // El tenant actual. 0 = fail-closed (request sin claim de tenant): el filtro global no
    // matchea ningún tenant real y devuelve vacío. Nunca es null en modo request.
    int TenantId { get; }

    // True solo fuera de un request (seeder/design-time/tests de sistema): desactiva el filtro.
    bool IsSystem { get; }
}
