using FirebaseAdmin;
using FirebaseAdmin.Messaging;
using Google.Apis.Auth.OAuth2;
using Habita.API.Configuration;
using Microsoft.Extensions.Options;

namespace Habita.API.Services;

// Implementación real de FCM (Firebase Admin SDK). La FirebaseApp/credencial se resuelve de
// forma PEREZOSA (mismo patrón que Lazy<Task<UrlSigner>> en FirebaseStorageService): si esto se
// inicializara ansiosamente en el constructor, TestAppFactory (credencial de mentira "{}" para
// pasar el chequeo de arranque) rompería cualquier test que use ese host, porque
// GoogleCredential.FromFile no puede parsear "{}". Al ser perezoso, solo se toca en el primer
// envío real.
public class FirebasePushMessagingClient : IPushMessagingClient
{
    private readonly FirebaseOptions _options;
    private readonly Lazy<Task<FirebaseMessaging>> _messaging;

    public FirebasePushMessagingClient(IOptions<FirebaseOptions> options, IHostEnvironment env)
    {
        _options = options.Value;
        // Se revalida acá también (además del arranque, en el bloque de Storage) para que el
        // cliente nunca cargue una ruta mala.
        var credentialPath = _options.ResolveAndValidate(env.ContentRootPath);
        _messaging = new Lazy<Task<FirebaseMessaging>>(() => CreateMessagingAsync(credentialPath, _options.ProjectId));
    }

    // Misma fábrica de credencial que FirebaseStorageService (CredentialFactory.FromFileAsync +
    // ToGoogleCredential) en vez del GoogleCredential.FromFile obsoleto.
    private static async Task<FirebaseMessaging> CreateMessagingAsync(string credentialPath, string projectId)
    {
        if (FirebaseApp.DefaultInstance is FirebaseApp existing)
            return FirebaseMessaging.GetMessaging(existing);

        var credential = await CredentialFactory.FromFileAsync<ServiceAccountCredential>(credentialPath, CancellationToken.None);
        var app = FirebaseApp.Create(new AppOptions
        {
            Credential = credential.ToGoogleCredential(),
            ProjectId = projectId,
        });
        return FirebaseMessaging.GetMessaging(app);
    }

    public async Task<IReadOnlyList<PushSendResult>> SendAsync(
        IReadOnlyList<PushMessage> messages, CancellationToken ct = default)
    {
        if (messages.Count == 0)
            return [];

        var messaging = await _messaging.Value;
        var fcmMessages = messages.Select(ToFcmMessage).ToList();
        var response = await messaging.SendEachAsync(fcmMessages, ct);

        return response.Responses
            .Select((r, i) => new PushSendResult(
                Token: messages[i].Token,
                Success: r.IsSuccess,
                TokenInvalid: !r.IsSuccess && IsTokenInvalid(r.Exception)))
            .ToList();
    }

    private static Message ToFcmMessage(PushMessage message)
    {
#pragma warning disable CS0618 // Token (registration token clásico) sigue siendo correcto acá;
        // Fid es para Firebase Installations, un esquema de identificación distinto que no usamos
        // (el cliente registra tokens FCM clásicos vía expo-notifications getDevicePushTokenAsync).
        return new Message
        {
            Token = message.Token,
            Notification = new Notification { Title = message.Title, Body = message.Body },
            Data = message.Data.ToDictionary(kv => kv.Key, kv => kv.Value),
        };
#pragma warning restore CS0618
    }

    // El token ya no sirve (desinstalada la app, token rotado, etc.): hay que borrarlo de
    // PushTokens para no seguir intentando en vano.
    private static bool IsTokenInvalid(FirebaseMessagingException? ex) =>
        ex?.MessagingErrorCode is MessagingErrorCode.Unregistered or MessagingErrorCode.InvalidArgument;
}
