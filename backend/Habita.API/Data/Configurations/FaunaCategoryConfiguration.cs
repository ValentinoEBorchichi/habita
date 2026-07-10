using Habita.API.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Habita.API.Data.Configurations;

public class FaunaCategoryConfiguration : IEntityTypeConfiguration<FaunaCategory>
{
    // Fecha de seed fija para que HasData sea determinístico entre migraciones.
    private static readonly DateTime SeedDate = new(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);

    public void Configure(EntityTypeBuilder<FaunaCategory> builder)
    {
        builder.ToTable("FaunaCategories");
        builder.HasKey(c => c.Id);

        builder.Property(c => c.Name).IsRequired().HasMaxLength(80);
        builder.Property(c => c.Slug).IsRequired().HasMaxLength(80);
        builder.Property(c => c.IconKey).IsRequired().HasMaxLength(60);

        builder.HasIndex(c => c.Slug).IsUnique();
        builder.HasIndex(c => c.IsActive);

        // La tabla cubre animales domésticos, de granja/ruta y silvestres. IconKey es el nombre
        // de un ícono real de lucide-react-native; cuando no existe el animal se usa uno aproximado.
        // DisplayOrder agrupa: mascotas 10s · granja 20s · silvestres 30s-40s · otro 90.
        // Se conservan los ids 1-6 existentes; las filas nuevas arrancan en 7.
        builder.HasData(
            // Mascotas / domésticos
            new FaunaCategory { Id = 7,  Name = "Perro", Slug = "perro", IconKey = "dog", DisplayOrder = 10, IsActive = true, CreatedAt = SeedDate },
            new FaunaCategory { Id = 8,  Name = "Gato", Slug = "gato", IconKey = "cat", DisplayOrder = 11, IsActive = true, CreatedAt = SeedDate },
            new FaunaCategory { Id = 9,  Name = "Conejo", Slug = "conejo", IconKey = "rabbit", DisplayOrder = 12, IsActive = true, CreatedAt = SeedDate },
            new FaunaCategory { Id = 10, Name = "Gallina", Slug = "gallina", IconKey = "egg", DisplayOrder = 13, IsActive = true, CreatedAt = SeedDate },
            new FaunaCategory { Id = 11, Name = "Pájaro doméstico", Slug = "pajaro-domestico", IconKey = "bird", DisplayOrder = 14, IsActive = true, CreatedAt = SeedDate },

            // Granja / ruta
            new FaunaCategory { Id = 12, Name = "Caballo", Slug = "caballo", IconKey = "paw-print", DisplayOrder = 20, IsActive = true, CreatedAt = SeedDate },
            new FaunaCategory { Id = 13, Name = "Vaca", Slug = "vaca", IconKey = "milk", DisplayOrder = 21, IsActive = true, CreatedAt = SeedDate },
            new FaunaCategory { Id = 14, Name = "Chancho", Slug = "chancho", IconKey = "piggy-bank", DisplayOrder = 22, IsActive = true, CreatedAt = SeedDate },
            new FaunaCategory { Id = 15, Name = "Cabra", Slug = "cabra", IconKey = "paw-print", DisplayOrder = 23, IsActive = true, CreatedAt = SeedDate },
            new FaunaCategory { Id = 16, Name = "Oveja", Slug = "oveja", IconKey = "paw-print", DisplayOrder = 24, IsActive = true, CreatedAt = SeedDate },

            // Fauna silvestre (zona NEA)
            new FaunaCategory { Id = 1,  Name = "Yacaré", Slug = "yacare", IconKey = "fish", DisplayOrder = 30, IsActive = true, CreatedAt = SeedDate },
            new FaunaCategory { Id = 3,  Name = "Carpincho", Slug = "carpincho", IconKey = "rat", DisplayOrder = 31, IsActive = true, CreatedAt = SeedDate },
            new FaunaCategory { Id = 2,  Name = "Mono carayá", Slug = "mono-caraya", IconKey = "squirrel", DisplayOrder = 32, IsActive = true, CreatedAt = SeedDate },
            new FaunaCategory { Id = 4,  Name = "Serpiente", Slug = "serpiente", IconKey = "worm", DisplayOrder = 33, IsActive = true, CreatedAt = SeedDate },
            new FaunaCategory { Id = 17, Name = "Lagarto (overo)", Slug = "lagarto", IconKey = "paw-print", DisplayOrder = 34, IsActive = true, CreatedAt = SeedDate },
            new FaunaCategory { Id = 18, Name = "Zorro", Slug = "zorro", IconKey = "paw-print", DisplayOrder = 35, IsActive = true, CreatedAt = SeedDate },
            new FaunaCategory { Id = 19, Name = "Comadreja", Slug = "comadreja", IconKey = "mouse", DisplayOrder = 36, IsActive = true, CreatedAt = SeedDate },
            new FaunaCategory { Id = 5,  Name = "Ave silvestre", Slug = "ave-silvestre", IconKey = "feather", DisplayOrder = 37, IsActive = true, CreatedAt = SeedDate },
            new FaunaCategory { Id = 20, Name = "Tortuga", Slug = "tortuga", IconKey = "turtle", DisplayOrder = 38, IsActive = true, CreatedAt = SeedDate },
            new FaunaCategory { Id = 21, Name = "Murciélago", Slug = "murcielago", IconKey = "paw-print", DisplayOrder = 39, IsActive = true, CreatedAt = SeedDate },
            new FaunaCategory { Id = 22, Name = "Insecto", Slug = "insecto", IconKey = "bug", DisplayOrder = 40, IsActive = true, CreatedAt = SeedDate },
            new FaunaCategory { Id = 23, Name = "Alacrán", Slug = "alacran", IconKey = "bug", DisplayOrder = 41, IsActive = true, CreatedAt = SeedDate },

            // Genérico
            new FaunaCategory { Id = 6,  Name = "Otro", Slug = "otro", IconKey = "paw-print", DisplayOrder = 90, IsActive = true, CreatedAt = SeedDate }
        );
    }
}
