namespace Habita.API.DTOs;

/// <summary>
/// Full category for the Authority management panel: like <see cref="CategoryDto"/> but also
/// exposes <see cref="IsActive"/> (so inactive ones can be listed/reactivated) and CreatedAt.
/// </summary>
public record CategoryAdminDto(
    int Id,
    string Name,
    string Slug,
    string IconKey,
    int DisplayOrder,
    bool IsActive,
    DateTime CreatedAt);
