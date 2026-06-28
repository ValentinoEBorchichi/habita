using Habita.API.Models.Enums;

namespace Habita.API.Models;

/// <summary>
/// A short-lived 6-digit code for minimal identity verification (phone for guests, email for
/// registration). One row per (Channel, Target), upserted on each request. The code itself is
/// stored hashed (SHA-256) — never in plaintext — mirroring <see cref="RefreshToken"/>.
/// </summary>
public class VerificationCode
{
    public Guid Id { get; set; }

    public VerificationChannel Channel { get; set; }

    /// <summary>Normalized destination: the phone number (Phone) or the email (Email).</summary>
    public string Target { get; set; } = string.Empty;

    public string CodeHash { get; set; } = string.Empty;

    public DateTime ExpiresAtUtc { get; set; }

    /// <summary>Failed verify attempts on the current code; resets when a new code is requested.</summary>
    public int AttemptCount { get; set; }

    /// <summary>Last time a code was sent — drives the resend cooldown.</summary>
    public DateTime LastSentAtUtc { get; set; }

    public DateTime CreatedAtUtc { get; set; }

    /// <summary>Set once the code is verified, so it can't be reused.</summary>
    public DateTime? ConsumedAtUtc { get; set; }
}
