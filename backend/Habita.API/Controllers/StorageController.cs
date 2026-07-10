using Habita.API.DTOs.Storage;
using Habita.API.Infrastructure;
using Habita.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Habita.API.Controllers;

[ApiController]
[Route("api/storage")]
public class StorageController : ControllerBase
{
    private readonly IStorageService _storage;

    public StorageController(IStorageService storage) => _storage = storage;

    // Permiso de subida para la foto de una alerta. Solo reportantes (anónimo o ciudadano), los
    // mismos roles que pueden crear alertas. El cliente sube a Firebase directo con el token.
    [HttpPost("upload-token")]
    [Authorize(Roles = "Anonymous,Citizen")]
    public async Task<ActionResult<UploadTokenResponse>> CreateUploadToken(
        UploadTokenRequest request, CancellationToken ct)
        => Ok(await _storage.CreateUploadTokenAsync(User.GetUserId(), request, ct));
}
