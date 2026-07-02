using Habita.API.DTOs.Alerts;
using Habita.API.DTOs.Common;
using Habita.API.Infrastructure;
using Habita.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Habita.API.Controllers;

[ApiController]
[Route("api/alerts")]
[Authorize] // any authenticated token (incl. guest) by default; tightened per action
public class AlertsController : ControllerBase
{
    private readonly IAlertService _alerts;

    public AlertsController(IAlertService alerts) => _alerts = alerts;

    /// <summary>Alerts with optional filters (lat/lng/radius/category/priority/status). Any token.</summary>
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<AlertListItemDto>>> List(
        [FromQuery] AlertFilters filters, CancellationToken ct)
        => Ok(await _alerts.ListAsync(filters, User.GetUserId(), ct));

    /// <summary>
    /// Paged alerts (page/pageSize + optional category/priority/status filters), newest-first.
    /// The slice is computed in the database. Any token. Used by the authority list (infinite scroll).
    /// </summary>
    [HttpGet("paged")]
    public async Task<ActionResult<PagedResult<AlertListItemDto>>> ListPaged(
        [FromQuery] AlertFilters filters, CancellationToken ct)
        => Ok(await _alerts.ListPagedAsync(filters, User.GetUserId(), ct));

    /// <summary>Single alert detail. Any token.</summary>
    [HttpGet("{id:guid}")]
    public async Task<ActionResult<AlertDetailDto>> GetById(Guid id, CancellationToken ct)
    {
        var alert = await _alerts.GetByIdAsync(id, User.GetUserId(), User.IsAuthority(), ct);
        return alert is null ? NotFound() : Ok(alert);
    }

    /// <summary>Create an alert. Anonymous or Citizen (authorities don't report — §9).</summary>
    [HttpPost]
    [Authorize(Roles = "Anonymous,Citizen")]
    public async Task<ActionResult<AlertDetailDto>> Create(CreateAlertRequest request, CancellationToken ct)
    {
        // Guest reporters have no DB row → store a null reporter, but keep their token subject in
        // AnonymousReporterId so they can delete their own alert within the session.
        var isGuest = User.IsAnonymous();
        var reporterId = isGuest ? null : User.GetUserId();
        var anonymousReporterId = isGuest ? User.GetUserId() : null;
        var created = await _alerts.CreateAsync(request, reporterId, anonymousReporterId, ct);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    /// <summary>
    /// Soft-delete (cancel) an alert. Authority, or the owner (Citizen reporter / guest creator).
    /// Only while still Pending with no validations. Cancelled alerts vanish from every read.
    /// </summary>
    [HttpDelete("{id:guid}")]
    [Authorize(Roles = "Anonymous,Citizen,Authority")]
    public async Task<IActionResult> Cancel(Guid id, CancellationToken ct)
    {
        await _alerts.CancelAsync(id, User.GetUserId(), User.IsAuthority(), ct);
        return NoContent();
    }

    /// <summary>Validate (confirm/reject) an alert. Citizen only, one vote per alert.</summary>
    [HttpPost("{id:guid}/validate")]
    [Authorize(Roles = "Citizen")]
    public async Task<ActionResult<AlertDetailDto>> Validate(
        Guid id, ValidateAlertRequest request, CancellationToken ct)
        => Ok(await _alerts.ValidateAsync(id, request, User.GetUserId(), ct));

    /// <summary>Change status (+ internal note / reason). Authority only.</summary>
    [HttpPut("{id:guid}/status")]
    [Authorize(Roles = "Authority")]
    public async Task<ActionResult<AlertDetailDto>> ChangeStatus(
        Guid id, ChangeStatusRequest request, CancellationToken ct)
        => Ok(await _alerts.ChangeStatusAsync(id, request, User.GetUserId(), ct));

    /// <summary>Follow an alert. Citizen only.</summary>
    [HttpPost("{id:guid}/follow")]
    [Authorize(Roles = "Citizen")]
    public async Task<IActionResult> Follow(Guid id, CancellationToken ct)
    {
        await _alerts.FollowAsync(id, User.GetUserId(), ct);
        return NoContent();
    }

    /// <summary>Unfollow an alert. Citizen only.</summary>
    [HttpDelete("{id:guid}/follow")]
    [Authorize(Roles = "Citizen")]
    public async Task<IActionResult> Unfollow(Guid id, CancellationToken ct)
    {
        await _alerts.UnfollowAsync(id, User.GetUserId(), ct);
        return NoContent();
    }

    /// <summary>The caller's own reports. Citizen only.</summary>
    [HttpGet("mine")]
    [Authorize(Roles = "Citizen")]
    public async Task<ActionResult<IReadOnlyList<AlertListItemDto>>> Mine(CancellationToken ct)
        => Ok(await _alerts.MineAsync(User.GetUserId(), ct));

    /// <summary>Alerts the caller follows. Citizen only.</summary>
    [HttpGet("followed")]
    [Authorize(Roles = "Citizen")]
    public async Task<ActionResult<IReadOnlyList<AlertListItemDto>>> Followed(CancellationToken ct)
        => Ok(await _alerts.FollowedAsync(User.GetUserId(), ct));
}
