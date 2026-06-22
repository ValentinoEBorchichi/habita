namespace Habita.API.DTOs.Storage;

/// <summary>
/// Short-lived upload grant for Firebase Storage. The client uploads the photo directly
/// to <see cref="UploadUrl"/> using <see cref="Token"/>, then sends back the resulting
/// public URL as Alert.PhotoUrl.
/// </summary>
public record UploadTokenResponse(
    string UploadUrl,
    string Token,
    string ObjectPath,
    DateTime ExpiresAtUtc);
