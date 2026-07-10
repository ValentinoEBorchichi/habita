using System.ComponentModel.DataAnnotations;

namespace Habita.API.DTOs.Users;

// Cuerpo de PUT /api/users/me. Todos los campos son opcionales (semántica de patch): solo se
// actualizan los que llegan. Los tokens anónimos no pueden editar el perfil.
public record UpdateUserRequest(
    [MaxLength(80)] string? DisplayName,
    [MaxLength(80)] string? Zone,
    [MaxLength(500)] string? AvatarUrl,
    [Range(100, 5000)] int? NotificationRadiusMeters);
