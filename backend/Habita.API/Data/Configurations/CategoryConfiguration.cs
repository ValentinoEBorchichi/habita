using Habita.API.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Habita.API.Data.Configurations;

public class CategoryConfiguration : IEntityTypeConfiguration<Category>
{
    // Fecha de seed fija para que HasData sea determinístico entre migraciones.
    private static readonly DateTime SeedDate = new(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);

    public void Configure(EntityTypeBuilder<Category> builder)
    {
        // Ex-"FaunaCategories" (renombrada en Bloque A; la migración usa RenameTable, sin pérdida de datos).
        builder.ToTable("Categories");
        builder.HasKey(c => c.Id);

        builder.Property(c => c.Name).IsRequired().HasMaxLength(80);
        builder.Property(c => c.Slug).IsRequired().HasMaxLength(80);
        builder.Property(c => c.IconKey).IsRequired().HasMaxLength(60);

        builder.HasIndex(c => c.Slug).IsUnique();
        builder.HasIndex(c => c.IsActive);

        // Una categoría pertenece a un módulo; no se borra un módulo con categorías colgando.
        builder.HasOne(c => c.Module)
            .WithMany(m => m.Categories)
            .HasForeignKey(c => c.ModuleId)
            .OnDelete(DeleteBehavior.Restrict);

        // La tabla cubre animales domésticos, de granja/ruta y silvestres. IconKey es el nombre
        // de un ícono real de lucide-react-native; cuando no existe el animal se usa uno aproximado.
        // DisplayOrder agrupa: mascotas 10s · granja 20s · silvestres 30s-40s · otro 90.
        // Se conservan los ids 1-6 existentes; las filas nuevas arrancan en 7.
        // Todas pertenecen al módulo Fauna (Bloque A).
        builder.HasData(
            // Mascotas / domésticos
            new Category { Id = 7,  ModuleId = Module.FaunaId, Name = "Perro", Slug = "perro", IconKey = "dog", DisplayOrder = 10, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 8,  ModuleId = Module.FaunaId, Name = "Gato", Slug = "gato", IconKey = "cat", DisplayOrder = 11, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 9,  ModuleId = Module.FaunaId, Name = "Conejo", Slug = "conejo", IconKey = "rabbit", DisplayOrder = 12, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 10, ModuleId = Module.FaunaId, Name = "Gallina", Slug = "gallina", IconKey = "egg", DisplayOrder = 13, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 11, ModuleId = Module.FaunaId, Name = "Pájaro doméstico", Slug = "pajaro-domestico", IconKey = "bird", DisplayOrder = 14, IsActive = true, CreatedAt = SeedDate },

            // Granja / ruta
            new Category { Id = 12, ModuleId = Module.FaunaId, Name = "Caballo", Slug = "caballo", IconKey = "paw-print", DisplayOrder = 20, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 13, ModuleId = Module.FaunaId, Name = "Vaca", Slug = "vaca", IconKey = "milk", DisplayOrder = 21, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 14, ModuleId = Module.FaunaId, Name = "Chancho", Slug = "chancho", IconKey = "piggy-bank", DisplayOrder = 22, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 15, ModuleId = Module.FaunaId, Name = "Cabra", Slug = "cabra", IconKey = "paw-print", DisplayOrder = 23, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 16, ModuleId = Module.FaunaId, Name = "Oveja", Slug = "oveja", IconKey = "paw-print", DisplayOrder = 24, IsActive = true, CreatedAt = SeedDate },

            // Fauna silvestre (zona NEA)
            new Category { Id = 1,  ModuleId = Module.FaunaId, Name = "Yacaré", Slug = "yacare", IconKey = "fish", DisplayOrder = 30, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 3,  ModuleId = Module.FaunaId, Name = "Carpincho", Slug = "carpincho", IconKey = "rat", DisplayOrder = 31, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 2,  ModuleId = Module.FaunaId, Name = "Mono carayá", Slug = "mono-caraya", IconKey = "squirrel", DisplayOrder = 32, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 4,  ModuleId = Module.FaunaId, Name = "Serpiente", Slug = "serpiente", IconKey = "worm", DisplayOrder = 33, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 17, ModuleId = Module.FaunaId, Name = "Lagarto (overo)", Slug = "lagarto", IconKey = "paw-print", DisplayOrder = 34, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 18, ModuleId = Module.FaunaId, Name = "Zorro", Slug = "zorro", IconKey = "paw-print", DisplayOrder = 35, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 19, ModuleId = Module.FaunaId, Name = "Comadreja", Slug = "comadreja", IconKey = "mouse", DisplayOrder = 36, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 5,  ModuleId = Module.FaunaId, Name = "Ave silvestre", Slug = "ave-silvestre", IconKey = "feather", DisplayOrder = 37, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 20, ModuleId = Module.FaunaId, Name = "Tortuga", Slug = "tortuga", IconKey = "turtle", DisplayOrder = 38, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 21, ModuleId = Module.FaunaId, Name = "Murciélago", Slug = "murcielago", IconKey = "paw-print", DisplayOrder = 39, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 22, ModuleId = Module.FaunaId, Name = "Insecto", Slug = "insecto", IconKey = "bug", DisplayOrder = 40, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 23, ModuleId = Module.FaunaId, Name = "Alacrán", Slug = "alacran", IconKey = "bug", DisplayOrder = 41, IsActive = true, CreatedAt = SeedDate },

            // Genérico
            new Category { Id = 6,  ModuleId = Module.FaunaId, Name = "Otro", Slug = "otro", IconKey = "paw-print", DisplayOrder = 90, IsActive = true, CreatedAt = SeedDate }
        );
    }
}
