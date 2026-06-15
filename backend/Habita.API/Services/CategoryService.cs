using Habita.API.Data;
using Habita.API.DTOs;
using Microsoft.EntityFrameworkCore;

namespace Habita.API.Services;

public class CategoryService : ICategoryService
{
    private readonly AppDbContext _db;

    public CategoryService(AppDbContext db) => _db = db;

    public async Task<IReadOnlyList<CategoryDto>> GetActiveAsync(CancellationToken ct = default)
        => await _db.FaunaCategories
            .Where(c => c.IsActive)
            .OrderBy(c => c.DisplayOrder)
            .Select(c => new CategoryDto(c.Id, c.Name, c.Slug, c.IconKey, c.DisplayOrder))
            .ToListAsync(ct);
}
