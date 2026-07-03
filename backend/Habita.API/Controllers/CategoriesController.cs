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

    /// <summary>Active fauna categories, ordered for the report selector. Public.</summary>
    [HttpGet]
    [AllowAnonymous]
    public async Task<ActionResult<IReadOnlyList<CategoryDto>>> GetAll(CancellationToken ct)
        => Ok(await _categories.GetActiveAsync(ct));

    /// <summary>All categories incl. inactive, for the management panel. Authority only.</summary>
    [HttpGet("all")]
    [Authorize(Roles = "Authority")]
    public async Task<ActionResult<IReadOnlyList<CategoryAdminDto>>> GetAllAdmin(CancellationToken ct)
        => Ok(await _categories.GetAllAsync(ct));

    /// <summary>Create a category. Authority only. 409 if the slug already exists.</summary>
    [HttpPost]
    [Authorize(Roles = "Authority")]
    public async Task<ActionResult<CategoryAdminDto>> Create(CreateCategoryRequest request, CancellationToken ct)
    {
        var created = await _categories.CreateAsync(request, ct);
        return CreatedAtAction(nameof(GetAllAdmin), new { }, created);
    }

    /// <summary>Update a category (name/icon/order/active). Slug is immutable. Authority only.</summary>
    [HttpPut("{id:int}")]
    [Authorize(Roles = "Authority")]
    public async Task<ActionResult<CategoryAdminDto>> Update(
        int id, UpdateCategoryRequest request, CancellationToken ct)
        => Ok(await _categories.UpdateAsync(id, request, ct));

    /// <summary>Logical delete (IsActive = false), preserving alert history. Authority only.</summary>
    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Authority")]
    public async Task<IActionResult> Deactivate(int id, CancellationToken ct)
    {
        await _categories.DeactivateAsync(id, ct);
        return NoContent();
    }
}
