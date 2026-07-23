using System.Security.Claims;
using Habita.API.Models.Enums;

namespace Habita.API.Infrastructure;

public static class ClaimsPrincipalExtensions
{
    // El sujeto del token (id de usuario, o el id sintético de invitado en tokens anónimos).
    public static string GetUserId(this ClaimsPrincipal user)
        => user.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;

    // El rol del token, con Anonymous por defecto.
    public static string GetRole(this ClaimsPrincipal user)
        => user.FindFirstValue(ClaimTypes.Role) ?? nameof(UserRole.Anonymous);

    public static bool IsAnonymous(this ClaimsPrincipal user)
        => user.GetRole() == nameof(UserRole.Anonymous);

    public static bool IsAuthority(this ClaimsPrincipal user)
        => user.GetRole() == nameof(UserRole.Authority);

    // El tenant del token (claim "tenant_id", Bloque B). null si el token no lo trae (emitido
    // antes del Bloque B): el provider lo trata como fail-closed (tenant 0 → sin datos).
    public static int? GetTenantId(this ClaimsPrincipal user)
        => int.TryParse(user.FindFirstValue(TenantClaimType), out var id) ? id : null;

    // Nombre del claim de tenant. Interno del backend; no forma parte del contrato del cliente.
    public const string TenantClaimType = "tenant_id";
}
