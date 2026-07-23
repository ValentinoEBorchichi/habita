namespace Habita.API.Services;

// Eventos de reputación. Los valores de puntos son fijos; cada método aplica un evento a un
// usuario. Los reportantes anónimos no tienen fila en AspNetUsers, así que pasar un userId
// null/desconocido no hace nada (los invitados nunca acumulan reputación).
public interface IReputationService
{
    // +15 — la alerta del usuario fue marcada como Resuelta por una autoridad.
    Task AwardReportResolvedAsync(string? userId, CancellationToken ct = default);

    // +10 — la alerta del usuario llegó a Verificada (≥3 confirmaciones o autoridad).
    Task AwardReportVerifiedAsync(string? userId, CancellationToken ct = default);

    // +5 — el usuario emitió una validación sobre una alerta.
    Task AwardValidationCastAsync(string? userId, CancellationToken ct = default);

    // −3 — la alerta del usuario fue marcada como Falsa automáticamente por la comunidad.
    Task PenalizeReportFalseByCommunityAsync(string? userId, CancellationToken ct = default);

    // −5 — la alerta del usuario fue marcada como Falsa por una autoridad.
    Task PenalizeReportFalseByAuthorityAsync(string? userId, CancellationToken ct = default);
}
