using System.Security.Claims;
using Habita.API.DTOs;
using Habita.API.Models;
using Habita.API.Models.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace Habita.API.Controllers;

[ApiController]
[Route("api/users")]
[Authorize]
public class UsersController : ControllerBase
{
    private readonly UserManager<User> _users;

    public UsersController(UserManager<User> users) => _users = users;

    /// <summary>
    /// Current profile from the JWT. Works for any authenticated token: guest tokens
    /// (role Anonymous, no DB row) get a synthetic profile from the claims; registered
    /// users get their stored profile.
    /// </summary>
    [HttpGet("me")]
    public async Task<ActionResult<UserMeDto>> Me()
    {
        var role = User.FindFirstValue(ClaimTypes.Role) ?? nameof(UserRole.Anonymous);
        var id = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;

        if (role == nameof(UserRole.Anonymous))
        {
            return Ok(new UserMeDto(
                id, string.Empty, "Invitado", role,
                Zone: null, ReputationPoints: 0, AvatarUrl: null,
                NotificationRadiusMeters: 0, CreatedAt: default));
        }

        var user = await _users.FindByIdAsync(id);
        if (user is null)
            return NotFound();

        return Ok(new UserMeDto(
            user.Id, user.Email ?? string.Empty, user.DisplayName, role,
            user.Zone, user.ReputationPoints, user.AvatarUrl,
            user.NotificationRadiusMeters, user.CreatedAt));
    }
}
