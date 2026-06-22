using System.ComponentModel.DataAnnotations;

namespace Habita.API.DTOs.Users;

/// <summary>Body for POST /api/users/push-token. Upserts the caller's FCM token.</summary>
public record RegisterPushTokenRequest(
    [property: Required] string FcmToken,
    [property: Required, MaxLength(20)] string Platform);
