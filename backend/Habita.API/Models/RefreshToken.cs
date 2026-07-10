namespace Habita.API.Models;

// Refresh token persistido (solo el hash, nunca el valor crudo). Habilita revocación y rotación:
// /api/auth/refresh valida el hash, lo revoca y emite uno nuevo. Los tokens de invitado NO tienen
// refresh token.
public class RefreshToken
{
    public Guid Id { get; set; }
    public string UserId { get; set; } = string.Empty;
    public User? User { get; set; }

    // Hash SHA-256 del token crudo. El valor crudo se devuelve al cliente una sola vez.
    public string TokenHash { get; set; } = string.Empty;

    public DateTime ExpiresAtUtc { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? RevokedAtUtc { get; set; }
    public string? ReplacedByTokenHash { get; set; }

    public bool IsActive => RevokedAtUtc is null && DateTime.UtcNow < ExpiresAtUtc;
}
