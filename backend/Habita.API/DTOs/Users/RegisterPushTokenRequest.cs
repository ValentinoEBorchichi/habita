using System.ComponentModel.DataAnnotations;

namespace Habita.API.DTOs.Users;

/// <summary>Body for POST /api/users/push-token. Upserts the caller's FCM token.</summary>
public record RegisterPushTokenRequest(
    [Required] string FcmToken,
    [Required, MaxLength(20)] string Platform);
