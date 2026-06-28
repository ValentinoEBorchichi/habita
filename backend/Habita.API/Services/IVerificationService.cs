using Habita.API.Models.Enums;

namespace Habita.API.Services;

/// <summary>
/// Issues and checks short-lived 6-digit verification codes (phone/email). Codes are stored
/// hashed; one active code per (channel, target). Enforces a resend cooldown, a TTL and a max
/// number of failed attempts. Throws <see cref="Infrastructure.AppException"/> on domain errors.
/// </summary>
public interface IVerificationService
{
    /// <summary>Generates a code, persists it (upsert) and sends it via the channel's sender.</summary>
    Task RequestCodeAsync(VerificationChannel channel, string target, CancellationToken ct = default);

    /// <summary>Validates the code; consumes it on success. Throws 400 on invalid/expired/too-many.</summary>
    Task VerifyAsync(VerificationChannel channel, string target, string code, CancellationToken ct = default);
}
