using Habita.API.DTOs;
using Habita.API.DTOs.Users;
using Habita.API.Infrastructure;
using Habita.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Habita.API.Controllers;

[ApiController]
[Route("api/users")]
[Authorize]
public class UsersController : ControllerBase
{
    private readonly IUserService _users;

    public UsersController(IUserService users) => _users = users;

    /// <summary>Current profile from the JWT (guest = synthetic, no DB row).</summary>
    [HttpGet("me")]
    public async Task<ActionResult<UserMeDto>> Me(CancellationToken ct)
        => Ok(await _users.MeAsync(User.GetUserId(), User.GetRole(), ct));

    /// <summary>Update the current profile. Registered users only (not guests).</summary>
    [HttpPut("me")]
    public async Task<ActionResult<UserMeDto>> UpdateMe(UpdateUserRequest request, CancellationToken ct)
    {
        if (User.IsAnonymous())
            throw AppException.Forbidden("Los invitados no pueden editar el perfil.");
        return Ok(await _users.UpdateAsync(User.GetUserId(), request, ct));
    }

    /// <summary>Register/refresh the caller's FCM push token. Registered users only.</summary>
    [HttpPost("push-token")]
    public async Task<IActionResult> RegisterPushToken(RegisterPushTokenRequest request, CancellationToken ct)
    {
        if (User.IsAnonymous())
            throw AppException.Forbidden("Los invitados no reciben notificaciones push.");
        await _users.RegisterPushTokenAsync(User.GetUserId(), request, ct);
        return NoContent();
    }
}
