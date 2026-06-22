using System.ComponentModel.DataAnnotations;

namespace Habita.API.DTOs.Auth;

public record ForgotPasswordRequest(
    [Required, EmailAddress] string Email);
