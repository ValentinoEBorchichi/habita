namespace Habita.API.DTOs.Auth;

/// <summary>Issued by guest/register/login/refresh. RefreshToken is null for guest tokens.</summary>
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
