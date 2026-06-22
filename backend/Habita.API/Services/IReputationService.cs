namespace Habita.API.Services;

/// <summary>
/// Reputation events (agt.md §7). The point values are fixed; each method applies one
/// event to a user. Anonymous reporters have no AspNetUsers row, so passing a null/unknown
/// userId is a safe no-op (guests never accrue reputation).
/// </summary>
public interface IReputationService
{
    /// <summary>+15 — the user's alert was marked Resolved by an authority.</summary>
    Task AwardAlertResolvedAsync(string? userId, CancellationToken ct = default);

    /// <summary>+10 — the user's alert reached Verified (≥3 confirmations or authority).</summary>
    Task AwardAlertVerifiedAsync(string? userId, CancellationToken ct = default);

    /// <summary>+5 — the user cast a validation on an alert.</summary>
    Task AwardValidationCastAsync(string? userId, CancellationToken ct = default);

    /// <summary>−3 — the user's alert was auto-marked False by the community.</summary>
    Task PenalizeAlertFalseByCommunityAsync(string? userId, CancellationToken ct = default);

    /// <summary>−5 — the user's alert was marked False by an authority.</summary>
    Task PenalizeAlertFalseByAuthorityAsync(string? userId, CancellationToken ct = default);
}
