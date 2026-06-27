using Google.Apis.Auth.OAuth2;
using Google.Cloud.Storage.V1;
using Habita.API.Configuration;
using Habita.API.DTOs.Storage;
using Microsoft.Extensions.Options;

namespace Habita.API.Services;

/// <summary>
/// Real Firebase Storage implementation: mints a short-lived V4 signed URL so the client
/// uploads the photo straight to the bucket (agt.md §3.6). The service-account private key
/// stays server-side; only the time-boxed URL is handed out (§8). The credential and bucket
/// come from the "Firebase" config section — nothing is hardcoded.
/// </summary>
public class FirebaseStorageService : IStorageService
{
    private readonly FirebaseOptions _options;
    private readonly Lazy<Task<UrlSigner>> _signer;

    public FirebaseStorageService(IOptions<FirebaseOptions> options, IHostEnvironment env)
    {
        _options = options.Value;
        // Re-validate here too (also done at startup) so the signer never loads a bad path.
        var credentialPath = _options.ResolveAndValidate(env.ContentRootPath);
        // The credential is parsed once, on first upload (the path is already validated above).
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
        var objectPath = $"alerts/{userId}/{Guid.NewGuid():N}{ext}";
        var expiry = TimeSpan.FromMinutes(_options.UploadUrlExpiryMinutes);

        // Signed PUT URL the client uploads the binary to.
        var signer = await _signer.Value;
        var uploadUrl = await signer.SignAsync(
            _options.StorageBucket, objectPath, expiry, HttpMethod.Put, cancellationToken: ct);

        return new UploadTokenResponse(
            UploadUrl: uploadUrl,
            PublicUrl: PublicUrlFor(objectPath),
            ObjectPath: objectPath,
            ExpiresAtUtc: DateTime.UtcNow.Add(expiry));
    }

    /// <summary>
    /// Permanent URL stored as Alert.PhotoUrl. Uses the Firebase download endpoint, which is
    /// governed by Storage Security Rules (a public `allow read` makes it readable without a
    /// token) — unlike the raw storage.googleapis.com endpoint, which needs IAM/ACL access.
    /// </summary>
    private string PublicUrlFor(string objectPath) =>
        $"https://firebasestorage.googleapis.com/v0/b/{_options.StorageBucket}/o/{Uri.EscapeDataString(objectPath)}?alt=media";

    private static string NormalizeExtension(string? ext)
    {
        if (string.IsNullOrWhiteSpace(ext))
            return ".jpg";
        return ext.StartsWith('.') ? ext : $".{ext}";
    }
}
