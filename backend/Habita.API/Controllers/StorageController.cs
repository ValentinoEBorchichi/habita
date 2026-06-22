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

    /// <summary>
    /// Upload grant for an alert photo. Reporters (Anonymous or Citizen) only — the same
    /// roles that can create alerts. The client uploads to Firebase directly with the token.
    /// </summary>
    [HttpPost("upload-token")]
    [Authorize(Roles = "Anonymous,Citizen")]
    public async Task<ActionResult<UploadTokenResponse>> CreateUploadToken(
        UploadTokenRequest request, CancellationToken ct)
        => Ok(await _storage.CreateUploadTokenAsync(User.GetUserId(), request, ct));
}
