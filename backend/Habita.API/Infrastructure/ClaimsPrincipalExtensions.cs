using System.Security.Claims;
using Habita.API.Models.Enums;

namespace Habita.API.Infrastructure;

public static class ClaimsPrincipalExtensions
{
    /// <summary>The token subject (user id, or the synthetic guest id for anonymous tokens).</summary>
    public static string GetUserId(this ClaimsPrincipal user)
        => user.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;

    /// <summary>The role from the token, defaulting to Anonymous.</summary>
    public static string GetRole(this ClaimsPrincipal user)
        => user.FindFirstValue(ClaimTypes.Role) ?? nameof(UserRole.Anonymous);

    public static bool IsAnonymous(this ClaimsPrincipal user)
        => user.GetRole() == nameof(UserRole.Anonymous);

    public static bool IsAuthority(this ClaimsPrincipal user)
        => user.GetRole() == nameof(UserRole.Authority);
}
