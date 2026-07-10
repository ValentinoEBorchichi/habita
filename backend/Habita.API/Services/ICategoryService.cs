using Habita.API.DTOs;

namespace Habita.API.Services;

public interface ICategoryService
{
    // Categorías activas, ordenadas para el selector de reporte (GET público).
    Task<IReadOnlyList<CategoryDto>> GetActiveAsync(CancellationToken ct = default);

    // Todas las categorías, incluidas las inactivas, para el panel de autoridad.
    Task<IReadOnlyList<CategoryAdminDto>> GetAllAsync(CancellationToken ct = default);

    // Crea una categoría (autoridad). 409 si el slug ya existe.
    Task<CategoryAdminDto> CreateAsync(CreateCategoryRequest request, CancellationToken ct = default);

    // Actualiza una categoría (autoridad). El slug es inmutable. 404 si no existe.
    Task<CategoryAdminDto> UpdateAsync(int id, UpdateCategoryRequest request, CancellationToken ct = default);

    // Baja lógica (IsActive = false); conserva la FK/historial de las alertas existentes.
    Task DeactivateAsync(int id, CancellationToken ct = default);
}
