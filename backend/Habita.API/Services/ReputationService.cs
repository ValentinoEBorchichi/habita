using Habita.API.Data;

namespace Habita.API.Services;

/// <summary>
/// Applies the §7 reputation events to <see cref="Models.User.ReputationPoints"/>.
/// Points never drop below zero. Unknown/null users (e.g. guest reporters with no DB row)
/// are ignored, so callers don't need to special-case anonymous reporters.
/// </summary>
public class ReputationService : IReputationService
{
    // Fixed point values (agt.md §7: +10 / +15 / +5 / −5 / −3).
    public const int AlertResolved = +15;
    public const int AlertVerified = +10;
    public const int ValidationCast = +5;
    public const int AlertFalseByCommunity = -3;
    public const int AlertFalseByAuthority = -5;

    private readonly AppDbContext _db;

    public ReputationService(AppDbContext db) => _db = db;

    public Task AwardAlertResolvedAsync(string? userId, CancellationToken ct = default)
        => ApplyAsync(userId, AlertResolved, ct);

    public Task AwardAlertVerifiedAsync(string? userId, CancellationToken ct = default)
        => ApplyAsync(userId, AlertVerified, ct);

    public Task AwardValidationCastAsync(string? userId, CancellationToken ct = default)
        => ApplyAsync(userId, ValidationCast, ct);

    public Task PenalizeAlertFalseByCommunityAsync(string? userId, CancellationToken ct = default)
        => ApplyAsync(userId, AlertFalseByCommunity, ct);

    public Task PenalizeAlertFalseByAuthorityAsync(string? userId, CancellationToken ct = default)
        => ApplyAsync(userId, AlertFalseByAuthority, ct);

    private async Task ApplyAsync(string? userId, int delta, CancellationToken ct)
    {
        if (string.IsNullOrEmpty(userId))
            return;

        var user = await _db.Users.FindAsync([userId], ct);
        if (user is null)
            return; // guest / deleted user → no-op

        user.ReputationPoints = Math.Max(0, user.ReputationPoints + delta);
        await _db.SaveChangesAsync(ct);
    }
}
