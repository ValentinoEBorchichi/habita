using Habita.API.DTOs.Reports;
using Habita.API.DTOs.Common;
using Habita.API.Infrastructure;
using Habita.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Habita.API.Controllers;

[ApiController]
// ⚠️ Wire congelado (Bloque A): la ruta sigue siendo api/alerts aunque la entidad ya es
// Report — el cliente mobile pega acá. Renombrar recién en Bloque C, junto con el cliente.
[Route("api/alerts")]
[Authorize] // por defecto cualquier token autenticado (incluido invitado); se restringe por acción
public class ReportsController : ControllerBase
{
    private readonly IReportService _reports;
    private readonly IImageValidationService _imageValidation;

    public ReportsController(IReportService reports, IImageValidationService imageValidation)
    {
        _reports = reports;
        _imageValidation = imageValidation;
    }

    // Alertas con filtros opcionales (lat/lng/radio/categoría/prioridad/estado).
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<ReportListItemDto>>> List(
        [FromQuery] ReportFilters filters, CancellationToken ct)
        => Ok(await _reports.ListAsync(filters, User.GetUserId(), ct));

    // Alertas paginadas (más nuevas primero), calculadas en la base. Usadas por la lista de autoridad.
    [HttpGet("paged")]
    public async Task<ActionResult<PagedResult<ReportListItemDto>>> ListPaged(
        [FromQuery] ReportFilters filters, CancellationToken ct)
        => Ok(await _reports.ListPagedAsync(filters, User.GetUserId(), ct));

    // Detalle de una alerta.
    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ReportDetailDto>> GetById(Guid id, CancellationToken ct)
    {
        var report = await _reports.GetByIdAsync(id, User.GetUserId(), User.IsAuthority(), ct);
        return report is null ? NotFound() : Ok(report);
    }

    // Crea una alerta. Anónimo o ciudadano (las autoridades no reportan).
    [HttpPost]
    [Authorize(Roles = "Anonymous,Citizen")]
    public async Task<ActionResult<ReportDetailDto>> Create(CreateReportRequest request, CancellationToken ct)
    {
        // Filtro antifraude previo, antes de guardar la foto: independiente de IReputationService
        // (eso actúa después, cuando la comunidad/autoridad marca un reporte existente como falso).
        // La foto sigue siendo opcional: si no hay PhotoUrl, no hay nada que validar.
        if (!string.IsNullOrWhiteSpace(request.PhotoUrl))
        {
            var validation = await _imageValidation.ValidateAsync(request.PhotoUrl, ct);
            if (!validation.IsValid)
                throw RejectionFor(validation.Reason!.Value);
        }

        // Los invitados no tienen fila en la base: se guarda reporter null, pero se conserva el
        // sujeto de su token en AnonymousReporterId para que puedan borrar su alerta en la sesión.
        var isGuest = User.IsAnonymous();
        var reporterId = isGuest ? null : User.GetUserId();
        var anonymousReporterId = isGuest ? User.GetUserId() : null;
        var created = await _reports.CreateAsync(request, reporterId, anonymousReporterId, ct);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    // 422 con "reason" en las Extensions: el cliente lo lee para mostrar el mensaje específico
    // y ofrecer sacar otra foto o continuar sin foto (nunca bloquea el reporte entero).
    private static AppException RejectionFor(ImageValidationReason reason)
    {
        var title = reason switch
        {
            ImageValidationReason.NoGps =>
                "La foto no tiene datos de ubicación (GPS). Sacá otra foto con la ubicación activada, o continuá sin foto.",
            ImageValidationReason.StaleTimestamp =>
                "La foto no parece haber sido tomada recién (la fecha no coincide). Sacá una foto nueva, o continuá sin foto.",
            _ => "No pudimos validar la foto. Sacá otra, o continuá sin foto.",
        };
        return AppException.UnprocessableEntity(title, new Dictionary<string, object?> { ["reason"] = reason.ToString() });
    }

    // Cancela una alerta. Autoridad o el dueño (reportante ciudadano / invitado), solo mientras
    // siga Pending y sin validaciones. Las canceladas desaparecen de todas las lecturas.
    [HttpDelete("{id:guid}")]
    [Authorize(Roles = "Anonymous,Citizen,Authority")]
    public async Task<IActionResult> Cancel(Guid id, CancellationToken ct)
    {
        await _reports.CancelAsync(id, User.GetUserId(), User.IsAuthority(), ct);
        return NoContent();
    }

    // Valida (confirma/rechaza) una alerta. Solo ciudadano, un voto por alerta.
    [HttpPost("{id:guid}/validate")]
    [Authorize(Roles = "Citizen")]
    public async Task<ActionResult<ReportDetailDto>> Validate(
        Guid id, ValidateReportRequest request, CancellationToken ct)
        => Ok(await _reports.ValidateAsync(id, request, User.GetUserId(), ct));

    // Cambia el estado (+ nota interna / motivo). Solo autoridad.
    [HttpPut("{id:guid}/status")]
    [Authorize(Roles = "Authority")]
    public async Task<ActionResult<ReportDetailDto>> ChangeStatus(
        Guid id, ChangeStatusRequest request, CancellationToken ct)
        => Ok(await _reports.ChangeStatusAsync(id, request, User.GetUserId(), ct));

    // Sigue una alerta. Solo ciudadano.
    [HttpPost("{id:guid}/follow")]
    [Authorize(Roles = "Citizen")]
    public async Task<IActionResult> Follow(Guid id, CancellationToken ct)
    {
        await _reports.FollowAsync(id, User.GetUserId(), ct);
        return NoContent();
    }

    // Deja de seguir una alerta. Solo ciudadano.
    [HttpDelete("{id:guid}/follow")]
    [Authorize(Roles = "Citizen")]
    public async Task<IActionResult> Unfollow(Guid id, CancellationToken ct)
    {
        await _reports.UnfollowAsync(id, User.GetUserId(), ct);
        return NoContent();
    }

    // Los reportes propios del usuario. Solo ciudadano.
    [HttpGet("mine")]
    [Authorize(Roles = "Citizen")]
    public async Task<ActionResult<IReadOnlyList<ReportListItemDto>>> Mine(CancellationToken ct)
        => Ok(await _reports.MineAsync(User.GetUserId(), ct));

    // Alertas que el usuario sigue. Solo ciudadano.
    [HttpGet("followed")]
    [Authorize(Roles = "Citizen")]
    public async Task<ActionResult<IReadOnlyList<ReportListItemDto>>> Followed(CancellationToken ct)
        => Ok(await _reports.FollowedAsync(User.GetUserId(), ct));
}
