using System.ComponentModel.DataAnnotations;

namespace Habita.API.DTOs;

// Cuerpo de PUT /api/categories/{id} (autoridad). El slug a propósito NO es editable (es el
// identificador estable). Se usa IsActive = false como baja lógica / reactivación.
public record UpdateCategoryRequest(
    [Required, MaxLength(80)] string Name,
    [Required, MaxLength(60)] string IconKey,
    [Range(0, 1000)] int DisplayOrder,
    bool IsActive);
