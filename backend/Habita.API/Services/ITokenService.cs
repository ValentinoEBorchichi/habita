namespace Habita.API.Services;

public interface ITokenService
{
    /// <summary>
    /// Builds a signed JWT access token with the given identity and role claim. An optional
    /// <paramref name="phone"/> (verified phone for guest sessions) is added as a "phone" claim.
    /// </summary>
    (string Token, DateTime ExpiresAtUtc) CreateAccessToken(
        string userId, string? email, string role, TimeSpan lifetime, string? phone = null);

    /// <summary>Generates a cryptographically random refresh token and its SHA-256 hash.</summary>
    (string Raw, string Hash) CreateRefreshToken();

    /// <summary>SHA-256 hash of a raw refresh token, for DB lookup.</summary>
    string HashRefreshToken(string raw);
}
