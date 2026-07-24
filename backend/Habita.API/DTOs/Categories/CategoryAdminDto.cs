namespace Habita.API.DTOs;

// Categoría completa para el panel de autoridad: como CategoryDto pero además expone IsActive
// (para listar/reactivar las inactivas) y CreatedAt.
public record CategoryAdminDto(
    int Id,
    string Name,
    string Slug,
    string IconKey,
    int DisplayOrder,
    bool IsActive,
    DateTime CreatedAt,
    int ModuleId);
