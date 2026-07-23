namespace Habita.API.Services;

// Un mensaje FCM a un token de dispositivo puntual.
public record PushMessage(string Token, string Title, string Body, IReadOnlyDictionary<string, string> Data);

// Resultado de un envío individual dentro de un batch.
public record PushSendResult(string Token, bool Success, bool TokenInvalid);

// Capa fina que solo sabe hablar con Firebase Cloud Messaging. Aísla el tipo FirebaseAdmin.Messaging.*
// del resto del código (misma idea que IHubContext<ReportsHub> para ReportRealtimeNotifier), así
// NotificationService y sus tests nunca dependen del SDK real.
public interface IPushMessagingClient
{
    Task<IReadOnlyList<PushSendResult>> SendAsync(IReadOnlyList<PushMessage> messages, CancellationToken ct = default);
}
