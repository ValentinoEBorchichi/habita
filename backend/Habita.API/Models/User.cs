using Habita.API.Models.Enums;
using Microsoft.AspNetCore.Identity;

namespace Habita.API.Models;

public class User : IdentityUser
{
    public string DisplayName { get; set; } = string.Empty;
    public string? Zone { get; set; }
    public int ReputationPoints { get; set; }
    public string? AvatarUrl { get; set; }
    public int NotificationRadiusMeters { get; set; } = 3000;

    // Copia desnormalizada del rol para lecturas rápidas / DTOs.
    // La fuente de verdad para [Authorize(Roles = ...)] sigue siendo AspNetUserRoles.
    public UserRole Role { get; set; } = UserRole.Citizen;
    public DateTime CreatedAt { get; set; }
}
