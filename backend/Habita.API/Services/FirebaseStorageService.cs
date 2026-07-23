using Google.Apis.Auth.OAuth2;
using Google.Cloud.Storage.V1;
using Habita.API.Configuration;
using Habita.API.DTOs.Storage;
using Microsoft.Extensions.Options;

namespace Habita.API.Services;

// Implementación real de Firebase Storage: genera una URL firmada V4 de corta duración para que
// el cliente suba la foto directo al bucket. La clave privada de la cuenta de servicio queda en
// el servidor; solo se entrega la URL temporal. La credencial y el bucket vienen de la config.
public class FirebaseStorageService : IStorageService
{
    private readonly FirebaseOptions _options;
    private readonly Lazy<Task<UrlSigner>> _signer;

    public FirebaseStorageService(IOptions<FirebaseOptions> options, IHostEnvironment env)
    {
        _options = options.Value;
        // Se revalida acá también (además del arranque) para que el signer nunca cargue una ruta mala.
        var credentialPath = _options.ResolveAndValidate(env.ContentRootPath);
        // La credencial se parsea una sola vez, en la primera subida.
        _signer = new Lazy<Task<UrlSigner>>(() => CreateSignerAsync(credentialPath));
    }

    private static async Task<UrlSigner> CreateSignerAsync(string credentialPath)
    {
        var credential = await CredentialFactory.FromFileAsync<ServiceAccountCredential>(credentialPath, CancellationToken.None);
        return UrlSigner.FromCredential(credential.ToGoogleCredential());
    }

    public async Task<UploadTokenResponse> CreateUploadTokenAsync(
        string userId, UploadTokenRequest request, CancellationToken ct = default)
    {
        var ext = NormalizeExtension(request.FileExtension);
        var objectPath = $"reports/{userId}/{Guid.NewGuid():N}{ext}";
        var expiry = TimeSpan.FromMinutes(_options.UploadUrlExpiryMinutes);

        // URL firmada de PUT a la que el cliente sube el binario.
        var signer = await _signer.Value;
        var uploadUrl = await signer.SignAsync(
            _options.StorageBucket, objectPath, expiry, HttpMethod.Put, cancellationToken: ct);

        return new UploadTokenResponse(
            UploadUrl: uploadUrl,
            PublicUrl: PublicUrlFor(objectPath),
            ObjectPath: objectPath,
            ExpiresAtUtc: DateTime.UtcNow.Add(expiry));
    }

    // URL permanente que se guarda en Report.PhotoUrl. Usa el endpoint de descarga de Firebase,
    // regido por las Storage Security Rules (con un `allow read` público es legible sin token).
    private string PublicUrlFor(string objectPath) =>
        $"https://firebasestorage.googleapis.com/v0/b/{_options.StorageBucket}/o/{Uri.EscapeDataString(objectPath)}?alt=media";

    private static string NormalizeExtension(string? ext)
    {
        if (string.IsNullOrWhiteSpace(ext))
            return ".jpg";
        return ext.StartsWith('.') ? ext : $".{ext}";
    }
}
