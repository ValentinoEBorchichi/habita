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

    // Tenant dueño (Bloque B). NO es ITenantOwned a propósito: se estampa explícitamente en
    // AuthService/DbSeeder, no por el override de SaveChanges. Y NO tiene filtro global — el
    // login busca por email antes de que exista claim de tenant, un filtro rompería la auth.
    // El aislamiento se logra porque ningún endpoint lista usuarios y la resolución de
    // destinatarios de notificaciones filtra por este TenantId.
    public int TenantId { get; set; }

    public DateTime CreatedAt { get; set; }
}
