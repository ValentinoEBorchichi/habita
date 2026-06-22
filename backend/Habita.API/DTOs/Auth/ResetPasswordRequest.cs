using System.ComponentModel.DataAnnotations;

namespace Habita.API.DTOs.Auth;

public record ResetPasswordRequest(
    [Required, EmailAddress] string Email,
    [Required] string Token,
    [Required, MinLength(8)] string NewPassword);
