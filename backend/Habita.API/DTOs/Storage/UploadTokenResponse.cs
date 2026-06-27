namespace Habita.API.DTOs.Storage;

/// <summary>
/// Short-lived upload grant for Firebase Storage. The client PUTs the photo binary directly
/// to <see cref="UploadUrl"/> (the signed URL), then stores <see cref="PublicUrl"/> as
/// Alert.PhotoUrl.
/// </summary>
public record UploadTokenResponse(
    string UploadUrl,
    string PublicUrl,
    string ObjectPath,
    DateTime ExpiresAtUtc);
