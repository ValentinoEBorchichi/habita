namespace Habita.API.Models;

// Módulo de la plataforma (Bloque A): Habita es una plataforma modular de gestión ciudadana
// y Fauna es el primer módulo real. Catálogo global (tenant-agnóstico); las categorías
// cuelgan de un módulo. Sembrado por HasData en ModuleConfiguration.
public class Module
{
    // Id del módulo Fauna sembrado por defecto. Hasta que exista un ABM de módulos (o el
    // ABM de categorías exponga la elección de módulo), el backend lo usa como default.
    public const int FaunaId = 1;

    public int Id { get; set; }

    // Slug único y estable (ej. "fauna"); clave programática, no user-facing.
    public string Key { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
    public int DisplayOrder { get; set; }
    public DateTime CreatedAt { get; set; }

    public ICollection<Category> Categories { get; set; } = new List<Category>();
}
