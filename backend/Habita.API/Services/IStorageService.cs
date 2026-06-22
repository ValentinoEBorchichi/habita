using Habita.API.DTOs.Storage;

namespace Habita.API.Services;

/// <summary>
/// Issues short-lived upload grants so the client can push photos straight to Firebase
/// Storage (agt.md §3.6). The Firebase Admin private key stays server-side only (§8).
/// </summary>
public interface IStorageService
{
    Task<UploadTokenResponse> CreateUploadTokenAsync(
        string userId, UploadTokenRequest request, CancellationToken ct = default);
}
