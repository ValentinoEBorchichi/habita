using Habita.API.DTOs;

namespace Habita.API.Services;

public interface ICategoryService
{
    /// <summary>Active categories, ordered for the report selector (public GET).</summary>
    Task<IReadOnlyList<CategoryDto>> GetActiveAsync(CancellationToken ct = default);

    /// <summary>All categories incl. inactive, for the Authority management panel.</summary>
    Task<IReadOnlyList<CategoryAdminDto>> GetAllAsync(CancellationToken ct = default);

    /// <summary>Creates a category (Authority). 409 if the slug already exists.</summary>
    Task<CategoryAdminDto> CreateAsync(CreateCategoryRequest request, CancellationToken ct = default);

    /// <summary>Updates a category (Authority). Slug is immutable. 404 if missing.</summary>
    Task<CategoryAdminDto> UpdateAsync(int id, UpdateCategoryRequest request, CancellationToken ct = default);

    /// <summary>Logical delete (IsActive = false) — preserves the FK/history of existing alerts.</summary>
    Task DeactivateAsync(int id, CancellationToken ct = default);
}
