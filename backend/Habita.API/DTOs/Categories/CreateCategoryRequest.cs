using System.ComponentModel.DataAnnotations;

namespace Habita.API.DTOs;

// Cuerpo de POST /api/categories (autoridad). Slug debe ser único y en kebab-case; es el
// identificador estable y no se puede cambiar después. Name se limpia en el servidor.
// Las categorías nuevas se crean activas.
public record CreateCategoryRequest(
    [Required, MaxLength(80)] string Name,
    [Required, MaxLength(80), RegularExpression("^[a-z0-9-]+$",
        ErrorMessage = "El slug solo admite minúsculas, números y guiones.")] string Slug,
    [Required, MaxLength(60)] string IconKey,
    [Range(0, 1000)] int DisplayOrder);
