namespace Habita.API.DTOs.Storage;

// Permiso de subida de corta duración para Firebase Storage. El cliente hace el PUT del binario
// de la foto a UploadUrl (la URL firmada) y luego guarda PublicUrl como Report.PhotoUrl.
public record UploadTokenResponse(
    string UploadUrl,
    string PublicUrl,
    string ObjectPath,
    DateTime ExpiresAtUtc);
