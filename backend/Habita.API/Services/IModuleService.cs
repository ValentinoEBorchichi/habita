using Habita.API.DTOs;

namespace Habita.API.Services;

public interface IModuleService
{
    // Módulos activos, ordenados, para el selector de módulo del cliente (GET público).
    Task<IReadOnlyList<ModuleDto>> GetActiveAsync(CancellationToken ct = default);
}
