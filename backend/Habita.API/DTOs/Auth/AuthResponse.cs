namespace Habita.API.DTOs.Auth;

// Lo emiten guest/register/login/refresh. RefreshToken es null para los tokens de invitado.
public record AuthResponse(
    string AccessToken,
    string? RefreshToken,
    DateTime ExpiresAtUtc,
    UserSummaryDto User,
    string TokenType = "Bearer");

public record UserSummaryDto(
    string Id,
    string Email,
    string DisplayName,
    string Role);
