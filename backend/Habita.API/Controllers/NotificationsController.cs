using Habita.API.DTOs.Notifications;
using Habita.API.Infrastructure;
using Habita.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Habita.API.Controllers;

[ApiController]
[Route("api/notifications")]
[Authorize]
public class NotificationsController : ControllerBase
{
    private readonly INotificationService _notifications;

    public NotificationsController(INotificationService notifications) => _notifications = notifications;

    // Centro de notificaciones del usuario actual. Un invitado nunca tiene fila de usuario, así
    // que no puede tener notificaciones.
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<NotificationDto>>> GetAll(CancellationToken ct)
    {
        if (User.IsAnonymous())
            throw AppException.Forbidden("Los invitados no tienen notificaciones.");
        return Ok(await _notifications.ListAsync(User.GetUserId(), ct));
    }

    [HttpPut("{id:guid}/read")]
    public async Task<IActionResult> MarkRead(Guid id, CancellationToken ct)
    {
        if (User.IsAnonymous())
            throw AppException.Forbidden("Los invitados no tienen notificaciones.");
        await _notifications.MarkReadAsync(id, User.GetUserId(), ct);
        return NoContent();
    }
}
