namespace Habita.API.Models;

/// <summary>
/// Persisted refresh token (hash only, never the raw value). Enables revocation
/// and rotation: /api/auth/refresh validates the hash, revokes it and issues a new one.
/// Guest tokens do NOT get a refresh token.
/// </summary>
public class RefreshToken
{
    public Guid Id { get; set; }
    public string UserId { get; set; } = string.Empty;
    public User? User { get; set; }

    /// <summary>SHA-256 hash of the raw token. The raw value is returned to the client only once.</summary>
    public string TokenHash { get; set; } = string.Empty;

    public DateTime ExpiresAtUtc { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? RevokedAtUtc { get; set; }
    public string? ReplacedByTokenHash { get; set; }

    public bool IsActive => RevokedAtUtc is null && DateTime.UtcNow < ExpiresAtUtc;
}
