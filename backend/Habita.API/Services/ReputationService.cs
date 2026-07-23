using Habita.API.Data;

namespace Habita.API.Services;

// Aplica los eventos de reputación a User.ReputationPoints. Los puntos nunca bajan de cero.
// Los usuarios desconocidos/null (ej. reportantes invitados sin fila en la base) se ignoran, así
// quien llama no necesita tratar de forma especial a los anónimos.
public class ReputationService : IReputationService
{
    // Valores de puntos fijos (+10 / +15 / +5 / −5 / −3).
    public const int AlertResolved = +15;
    public const int ReportVerified = +10;
    public const int ValidationCast = +5;
    public const int ReportFalseByCommunity = -3;
    public const int ReportFalseByAuthority = -5;

    private readonly AppDbContext _db;

    public ReputationService(AppDbContext db) => _db = db;

    public Task AwardReportResolvedAsync(string? userId, CancellationToken ct = default)
        => ApplyAsync(userId, AlertResolved, ct);

    public Task AwardReportVerifiedAsync(string? userId, CancellationToken ct = default)
        => ApplyAsync(userId, ReportVerified, ct);

    public Task AwardValidationCastAsync(string? userId, CancellationToken ct = default)
        => ApplyAsync(userId, ValidationCast, ct);

    public Task PenalizeReportFalseByCommunityAsync(string? userId, CancellationToken ct = default)
        => ApplyAsync(userId, ReportFalseByCommunity, ct);

    public Task PenalizeReportFalseByAuthorityAsync(string? userId, CancellationToken ct = default)
        => ApplyAsync(userId, ReportFalseByAuthority, ct);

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
