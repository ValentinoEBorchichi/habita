using System.ComponentModel.DataAnnotations;

namespace Habita.API.DTOs.Auth;

public record RefreshRequest(
    [property: Required] string RefreshToken);
