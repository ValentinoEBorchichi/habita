using System.ComponentModel.DataAnnotations;

namespace Habita.API.DTOs.Auth;

public record LoginRequest(
    [property: Required, EmailAddress] string Email,
    [property: Required] string Password);
