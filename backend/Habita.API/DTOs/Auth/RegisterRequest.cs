using System.ComponentModel.DataAnnotations;

namespace Habita.API.DTOs.Auth;

public record RegisterRequest(
    [Required, EmailAddress] string Email,
    [Required, MinLength(8)] string Password,
    [Required, MaxLength(80)] string DisplayName,
    [MaxLength(80)] string? Zone);
