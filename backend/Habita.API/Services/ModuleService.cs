using Habita.API.Data;
using Habita.API.DTOs;
using Microsoft.EntityFrameworkCore;

namespace Habita.API.Services;

public class ModuleService : IModuleService
{
    private readonly AppDbContext _db;

    public ModuleService(AppDbContext db) => _db = db;

    public async Task<IReadOnlyList<ModuleDto>> GetActiveAsync(CancellationToken ct = default)
        => await _db.Modules
            .Where(m => m.IsActive)
            .OrderBy(m => m.DisplayOrder)
            .Select(m => new ModuleDto(m.Id, m.Key, m.Name, m.DisplayOrder))
            .ToListAsync(ct);
}
