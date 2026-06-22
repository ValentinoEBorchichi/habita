using System.ComponentModel.DataAnnotations;

namespace Habita.API.DTOs.Auth;

public record RefreshRequest(
    [Required] string RefreshToken);
