using System.ComponentModel.DataAnnotations;

namespace Habita.API.DTOs.Users;

// Cuerpo de POST /api/users/push-token. Inserta o actualiza el token FCM del usuario.
public record RegisterPushTokenRequest(
    [Required] string FcmToken,
    [Required, MaxLength(20)] string Platform);
