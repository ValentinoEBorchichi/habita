using System.ComponentModel.DataAnnotations;

namespace Habita.API.DTOs;

/// <summary>
/// Body for PUT /api/categories/{id} (Authority). The slug is intentionally NOT editable
/// (stable identifier). Use <see cref="IsActive"/> = false as the logical delete / reactivation.
/// </summary>
public record UpdateCategoryRequest(
    [Required, MaxLength(80)] string Name,
    [Required, MaxLength(60)] string IconKey,
    [Range(0, 1000)] int DisplayOrder,
    bool IsActive);
