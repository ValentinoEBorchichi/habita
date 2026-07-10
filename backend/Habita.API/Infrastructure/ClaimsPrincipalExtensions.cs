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
}
