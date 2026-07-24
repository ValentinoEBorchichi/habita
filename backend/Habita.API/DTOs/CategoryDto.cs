namespace Habita.API.DTOs;

public record CategoryDto(
    int Id,
    string Name,
    string Slug,
    string IconKey,
    int DisplayOrder,
    int ModuleId);
