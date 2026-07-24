using Habita.API.DTOs;
using Habita.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Habita.API.Controllers;

[ApiController]
[Route("api/modules")]
public class ModulesController : ControllerBase
{
    private readonly IModuleService _modules;

    public ModulesController(IModuleService modules) => _modules = modules;

    // Módulos activos, para el selector de módulo del cliente (crear reporte / filtros). Público.
    [HttpGet]
    [AllowAnonymous]
    public async Task<ActionResult<IReadOnlyList<ModuleDto>>> GetAll(CancellationToken ct)
        => Ok(await _modules.GetActiveAsync(ct));
}
