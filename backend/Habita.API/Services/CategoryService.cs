using Habita.API.Data;
using Habita.API.DTOs;
using Habita.API.Infrastructure;
using Habita.API.Models;
using Microsoft.EntityFrameworkCore;

namespace Habita.API.Services;

public class CategoryService : ICategoryService
{
    private readonly AppDbContext _db;
    private readonly ITextSanitizer _sanitizer;

    public CategoryService(AppDbContext db, ITextSanitizer sanitizer)
    {
        _db = db;
        _sanitizer = sanitizer;
    }

    public async Task<IReadOnlyList<CategoryDto>> GetActiveAsync(CancellationToken ct = default)
        => await _db.Categories
            .Where(c => c.IsActive)
            .OrderBy(c => c.DisplayOrder)
            .Select(c => new CategoryDto(c.Id, c.Name, c.Slug, c.IconKey, c.DisplayOrder, c.ModuleId))
            .ToListAsync(ct);

    public async Task<IReadOnlyList<CategoryAdminDto>> GetAllAsync(CancellationToken ct = default)
        => await _db.Categories
            .OrderBy(c => c.DisplayOrder).ThenBy(c => c.Id)
            .Select(c => new CategoryAdminDto(
                c.Id, c.Name, c.Slug, c.IconKey, c.DisplayOrder, c.IsActive, c.CreatedAt, c.ModuleId))
            .ToListAsync(ct);

    public async Task<CategoryAdminDto> CreateAsync(
        CreateCategoryRequest request, CancellationToken ct = default)
    {
        var slug = request.Slug.Trim().ToLowerInvariant();

        // Chequeo amable; el índice único de Slug es la garantía real (ver el catch).
        if (await _db.Categories.AnyAsync(c => c.Slug == slug, ct))
            throw AppException.Conflict("Ya existe una categoría con ese slug.");

        if (!await _db.Modules.AnyAsync(m => m.Id == request.ModuleId && m.IsActive, ct))
            throw AppException.BadRequest("El módulo indicado no existe o no está activo.");

        var category = new Category
        {
            // Bloque D: el módulo lo elige la autoridad en el ABM (antes hardcodeado a Fauna).
            ModuleId = request.ModuleId,
            Name = _sanitizer.Clean(request.Name) ?? string.Empty, // texto libre → se quita el HTML (XSS)
            Slug = slug,
            IconKey = request.IconKey.Trim(),
            DisplayOrder = request.DisplayOrder,
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
        };

        _db.Categories.Add(category);
        try
        {
            await _db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            // Perdió la carrera contra el índice único de Slug.
            throw AppException.Conflict("Ya existe una categoría con ese slug.");
        }

        return ToAdminDto(category);
    }

    public async Task<CategoryAdminDto> UpdateAsync(
        int id, UpdateCategoryRequest request, CancellationToken ct = default)
    {
        var category = await _db.Categories.FirstOrDefaultAsync(c => c.Id == id, ct)
            ?? throw AppException.NotFound("La categoría no existe.");

        category.Name = _sanitizer.Clean(request.Name) ?? string.Empty;
        category.IconKey = request.IconKey.Trim();
        category.DisplayOrder = request.DisplayOrder;
        category.IsActive = request.IsActive; // el slug es inmutable.

        await _db.SaveChangesAsync(ct);
        return ToAdminDto(category);
    }

    public async Task DeactivateAsync(int id, CancellationToken ct = default)
    {
        var category = await _db.Categories.FirstOrDefaultAsync(c => c.Id == id, ct)
            ?? throw AppException.NotFound("La categoría no existe.");

        // Solo baja lógica: las alertas referencian categorías, un borrado real rompería la
        // FK/historial. Se reactiva por PUT (IsActive = true).
        if (!category.IsActive)
            return; // idempotente

        category.IsActive = false;
        await _db.SaveChangesAsync(ct);
    }

    private static CategoryAdminDto ToAdminDto(Category c)
        => new(c.Id, c.Name, c.Slug, c.IconKey, c.DisplayOrder, c.IsActive, c.CreatedAt, c.ModuleId);
}
