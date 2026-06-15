using System.ComponentModel.DataAnnotations;

namespace Habita.API.DTOs.Auth;

public record ForgotPasswordRequest(
    [property: Required, EmailAddress] string Email);
