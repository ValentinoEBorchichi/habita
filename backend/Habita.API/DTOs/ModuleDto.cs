namespace Habita.API.DTOs;

// Módulo de la plataforma para el selector del cliente (crear reporte / filtros). Catálogo
// global (no per-tenant, ver Module.cs).
public record ModuleDto(
    int Id,
    string Key,
    string Name,
    int DisplayOrder);
