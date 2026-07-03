using System.ComponentModel.DataAnnotations;

namespace Habita.API.DTOs;

/// <summary>
/// Body for POST /api/categories (Authority). <see cref="Slug"/> must be unique and kebab-case;
/// it is the stable identifier and cannot be changed afterwards. <see cref="Name"/> is sanitized
/// server-side (free text). New categories are created active.
/// </summary>
public record CreateCategoryRequest(
    [Required, MaxLength(80)] string Name,
    [Required, MaxLength(80), RegularExpression("^[a-z0-9-]+$",
        ErrorMessage = "El slug solo admite minúsculas, números y guiones.")] string Slug,
    [Required, MaxLength(60)] string IconKey,
    [Range(0, 1000)] int DisplayOrder);
