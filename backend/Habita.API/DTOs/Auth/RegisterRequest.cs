using System.ComponentModel.DataAnnotations;

namespace Habita.API.DTOs.Auth;

public record RegisterRequest(
    [property: Required, EmailAddress] string Email,
    [property: Required, MinLength(8)] string Password,
    [property: Required, MaxLength(80)] string DisplayName,
    [property: MaxLength(80)] string? Zone);
