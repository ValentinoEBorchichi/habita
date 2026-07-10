using Habita.API.Data;

namespace Habita.API.Services;

// Aplica los eventos de reputación a User.ReputationPoints. Los puntos nunca bajan de cero.
// Los usuarios desconocidos/null (ej. reportantes invitados sin fila en la base) se ignoran, así
// quien llama no necesita tratar de forma especial a los anónimos.
public class ReputationService : IReputationService
{
    // Valores de puntos fijos (+10 / +15 / +5 / −5 / −3).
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
            return; // invitado / usuario borrado → no hace nada

        user.ReputationPoints = Math.Max(0, user.ReputationPoints + delta);
        await _db.SaveChangesAsync(ct);
    }
}
