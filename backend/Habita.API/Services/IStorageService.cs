using Habita.API.DTOs.Storage;

namespace Habita.API.Services;

// Emite permisos de subida de corta duración para que el cliente suba las fotos directo a
// Firebase Storage. La clave privada del Admin de Firebase queda solo en el servidor.
public interface IStorageService
{
    Task<UploadTokenResponse> CreateUploadTokenAsync(
        string userId, UploadTokenRequest request, CancellationToken ct = default);
}
