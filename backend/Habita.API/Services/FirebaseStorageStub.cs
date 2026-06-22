using Habita.API.DTOs.Storage;

namespace Habita.API.Services;

/// <summary>
/// TODO(Firebase): replace with a real implementation using the Firebase Admin SDK
/// (generate a signed upload URL / resumable session for the alert-photos bucket).
/// This stub lets the build and the upload-token endpoint work before Firebase is
/// configured — it returns a deterministic placeholder URL and a fake token, NOT a
/// usable upload grant. Wire the real bucket via the "Firebase" config section (§14).
/// </summary>
public class FirebaseStorageStub : IStorageService
{
    private const string PlaceholderBucket = "https://storage.googleapis.com/habita-uploads";

    public Task<UploadTokenResponse> CreateUploadTokenAsync(
        string userId, UploadTokenRequest request, CancellationToken ct = default)
    {
        var ext = NormalizeExtension(request.FileExtension);
        var objectPath = $"alerts/{userId}/{Guid.NewGuid():N}{ext}";

        var response = new UploadTokenResponse(
            UploadUrl: $"{PlaceholderBucket}/{objectPath}",
            Token: Guid.NewGuid().ToString("N"), // TODO: real Firebase signed token
            ObjectPath: objectPath,
            ExpiresAtUtc: DateTime.UtcNow.AddMinutes(15));

        return Task.FromResult(response);
    }

    private static string NormalizeExtension(string? ext)
    {
        if (string.IsNullOrWhiteSpace(ext))
            return ".jpg";
        return ext.StartsWith('.') ? ext : $".{ext}";
    }
}
