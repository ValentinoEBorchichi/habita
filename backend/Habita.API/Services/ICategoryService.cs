using Habita.API.DTOs;

namespace Habita.API.Services;

public interface ICategoryService
{
    Task<IReadOnlyList<CategoryDto>> GetActiveAsync(CancellationToken ct = default);
}
