namespace Habita.API.Models;

public class FaunaCategory
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;

    // Nombre del ícono de Lucide (ej. "bird"); el cliente lo mapea en constants/icons.ts.
    public string IconKey { get; set; } = string.Empty;
    public int DisplayOrder { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; }

    public ICollection<Alert> Alerts { get; set; } = new List<Alert>();
}
