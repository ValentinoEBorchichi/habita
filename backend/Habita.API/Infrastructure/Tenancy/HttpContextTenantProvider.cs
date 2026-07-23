using Microsoft.AspNetCore.Http;

namespace Habita.API.Infrastructure.Tenancy;

// Provider por request (scoped): resuelve el tenant desde el claim tenant_id del JWT del caller.
// Fail-closed por diseño: si hay un request pero sin claim de tenant (token viejo previo al
// Bloque B, o endpoint [AllowAnonymous] sin token), TenantId = 0, un tenant que no existe →
// el filtro global no matchea nada y toda lectura tenant-owned sale vacía. Nunca fail-open.
public sealed class HttpContextTenantProvider : ITenantProvider
{
    private readonly IHttpContextAccessor _accessor;

    public HttpContextTenantProvider(IHttpContextAccessor accessor) => _accessor = accessor;

    public int TenantId => _accessor.HttpContext?.User.GetTenantId() ?? 0;

    // Dentro de un request nunca es modo sistema: siempre se aplica el filtro (con TenantId real o 0).
    public bool IsSystem => false;
}
