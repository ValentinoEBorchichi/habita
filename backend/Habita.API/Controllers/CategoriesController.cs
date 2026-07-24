using Habita.API.DTOs;
using Habita.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Habita.API.Controllers;

[ApiController]
[Route("api/categories")]
public class CategoriesController : ControllerBase
{
    private readonly ICategoryService _categories;

    public CategoriesController(ICategoryService categories) => _categories = categories;

    // Categorías activas de todos los módulos, ordenadas, para el selector de reporte. Público.
    [HttpGet]
    [AllowAnonymous]
    public async Task<ActionResult<IReadOnlyList<CategoryDto>>> GetAll(CancellationToken ct)
        => Ok(await _categories.GetActiveAsync(ct));

    // Todas las categorías, incluidas las inactivas, para el panel de gestión. Solo autoridad.
    [HttpGet("all")]
    [Authorize(Roles = "Authority")]
    public async Task<ActionResult<IReadOnlyList<CategoryAdminDto>>> GetAllAdmin(CancellationToken ct)
        => Ok(await _categories.GetAllAsync(ct));

    // Crea una categoría. Solo autoridad. 409 si el slug ya existe.
    [HttpPost]
    [Authorize(Roles = "Authority")]
    public async Task<ActionResult<CategoryAdminDto>> Create(CreateCategoryRequest request, CancellationToken ct)
    {
        var created = await _categories.CreateAsync(request, ct);
        return CreatedAtAction(nameof(GetAllAdmin), new { }, created);
    }

    // Actualiza una categoría (nombre/ícono/orden/activa). El slug es inmutable. Solo autoridad.
    [HttpPut("{id:int}")]
    [Authorize(Roles = "Authority")]
    public async Task<ActionResult<CategoryAdminDto>> Update(
        int id, UpdateCategoryRequest request, CancellationToken ct)
        => Ok(await _categories.UpdateAsync(id, request, ct));

    // Baja lógica (IsActive = false), conservando el historial de alertas. Solo autoridad.
    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Authority")]
    public async Task<IActionResult> Deactivate(int id, CancellationToken ct)
    {
        await _categories.DeactivateAsync(id, ct);
        return NoContent();
    }
}
