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

        // Slug único POR TENANT (Bloque B): dos municipios pueden tener el mismo slug de categoría.
        builder.HasIndex(c => new { c.TenantId, c.Slug }).IsUnique();
        builder.HasIndex(c => c.IsActive);

        // Una categoría pertenece a un módulo; no se borra un módulo con categorías colgando.
        builder.HasOne(c => c.Module)
            .WithMany(m => m.Categories)
            .HasForeignKey(c => c.ModuleId)
            .OnDelete(DeleteBehavior.Restrict);

        // Tenant dueño (Bloque B).
        builder.HasOne<Tenant>()
            .WithMany()
            .HasForeignKey(c => c.TenantId)
            .OnDelete(DeleteBehavior.Restrict);

        // IconKey es el nombre de un ícono real de lucide-react-native (o uno aproximado si no
        // existe el específico). DisplayOrder agrupa POR MÓDULO, no globalmente — el rango
        // "mascotas 10s · granja 20s · silvestres 30s-40s · otro 90" es la taxonomía propia de
        // Fauna (ids 1-23; se conservan los ids 1-6 originales, las filas nuevas de Fauna
        // arrancan en 7). Baches (Bloque D, ids 24+) tiene su propio rango 10/20/30/90 sin
        // relación con el de Fauna: agrupar por DisplayOrder solo tiene sentido dentro de un
        // mismo módulo (ver mobile/src/features/categories/groups.ts).
        builder.HasData(
            // Mascotas / domésticos
            new Category { Id = 7,  TenantId = Tenant.DefaultId, ModuleId = Module.FaunaId, Name = "Perro", Slug = "perro", IconKey = "dog", DisplayOrder = 10, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 8,  TenantId = Tenant.DefaultId, ModuleId = Module.FaunaId, Name = "Gato", Slug = "gato", IconKey = "cat", DisplayOrder = 11, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 9,  TenantId = Tenant.DefaultId, ModuleId = Module.FaunaId, Name = "Conejo", Slug = "conejo", IconKey = "rabbit", DisplayOrder = 12, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 10, TenantId = Tenant.DefaultId, ModuleId = Module.FaunaId, Name = "Gallina", Slug = "gallina", IconKey = "egg", DisplayOrder = 13, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 11, TenantId = Tenant.DefaultId, ModuleId = Module.FaunaId, Name = "Pájaro doméstico", Slug = "pajaro-domestico", IconKey = "bird", DisplayOrder = 14, IsActive = true, CreatedAt = SeedDate },

            // Granja / ruta
            new Category { Id = 12, TenantId = Tenant.DefaultId, ModuleId = Module.FaunaId, Name = "Caballo", Slug = "caballo", IconKey = "paw-print", DisplayOrder = 20, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 13, TenantId = Tenant.DefaultId, ModuleId = Module.FaunaId, Name = "Vaca", Slug = "vaca", IconKey = "milk", DisplayOrder = 21, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 14, TenantId = Tenant.DefaultId, ModuleId = Module.FaunaId, Name = "Chancho", Slug = "chancho", IconKey = "piggy-bank", DisplayOrder = 22, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 15, TenantId = Tenant.DefaultId, ModuleId = Module.FaunaId, Name = "Cabra", Slug = "cabra", IconKey = "paw-print", DisplayOrder = 23, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 16, TenantId = Tenant.DefaultId, ModuleId = Module.FaunaId, Name = "Oveja", Slug = "oveja", IconKey = "paw-print", DisplayOrder = 24, IsActive = true, CreatedAt = SeedDate },

            // Fauna silvestre (zona NEA)
            new Category { Id = 1,  TenantId = Tenant.DefaultId, ModuleId = Module.FaunaId, Name = "Yacaré", Slug = "yacare", IconKey = "fish", DisplayOrder = 30, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 3,  TenantId = Tenant.DefaultId, ModuleId = Module.FaunaId, Name = "Carpincho", Slug = "carpincho", IconKey = "rat", DisplayOrder = 31, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 2,  TenantId = Tenant.DefaultId, ModuleId = Module.FaunaId, Name = "Mono carayá", Slug = "mono-caraya", IconKey = "squirrel", DisplayOrder = 32, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 4,  TenantId = Tenant.DefaultId, ModuleId = Module.FaunaId, Name = "Serpiente", Slug = "serpiente", IconKey = "worm", DisplayOrder = 33, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 17, TenantId = Tenant.DefaultId, ModuleId = Module.FaunaId, Name = "Lagarto (overo)", Slug = "lagarto", IconKey = "paw-print", DisplayOrder = 34, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 18, TenantId = Tenant.DefaultId, ModuleId = Module.FaunaId, Name = "Zorro", Slug = "zorro", IconKey = "paw-print", DisplayOrder = 35, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 19, TenantId = Tenant.DefaultId, ModuleId = Module.FaunaId, Name = "Comadreja", Slug = "comadreja", IconKey = "mouse", DisplayOrder = 36, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 5,  TenantId = Tenant.DefaultId, ModuleId = Module.FaunaId, Name = "Ave silvestre", Slug = "ave-silvestre", IconKey = "feather", DisplayOrder = 37, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 20, TenantId = Tenant.DefaultId, ModuleId = Module.FaunaId, Name = "Tortuga", Slug = "tortuga", IconKey = "turtle", DisplayOrder = 38, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 21, TenantId = Tenant.DefaultId, ModuleId = Module.FaunaId, Name = "Murciélago", Slug = "murcielago", IconKey = "paw-print", DisplayOrder = 39, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 22, TenantId = Tenant.DefaultId, ModuleId = Module.FaunaId, Name = "Insecto", Slug = "insecto", IconKey = "bug", DisplayOrder = 40, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 23, TenantId = Tenant.DefaultId, ModuleId = Module.FaunaId, Name = "Alacrán", Slug = "alacran", IconKey = "bug", DisplayOrder = 41, IsActive = true, CreatedAt = SeedDate },

            // Genérico
            new Category { Id = 6,  TenantId = Tenant.DefaultId, ModuleId = Module.FaunaId, Name = "Otro", Slug = "otro", IconKey = "paw-print", DisplayOrder = 90, IsActive = true, CreatedAt = SeedDate },

            // Módulo Baches (Bloque D). IDs desde 101 a propósito: 24+ es donde caen categorías
            // creadas ad-hoc por el ABM (ver DbSeeder, que avanza la secuencia más allá del
            // MAX(Id) existente) — reservar un bloque alto por módulo evita choques de PK con
            // HasData en cualquier entorno. Slug único es (TenantId, Slug): "otro" ya está
            // tomado por Fauna en este tenant, por eso "otro-baches".
            new Category { Id = 101, TenantId = Tenant.DefaultId, ModuleId = Module.BachesId, Name = "Bache pequeño", Slug = "bache-pequeno", IconKey = "cone", DisplayOrder = 10, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 102, TenantId = Tenant.DefaultId, ModuleId = Module.BachesId, Name = "Bache grande", Slug = "bache-grande", IconKey = "construction", DisplayOrder = 20, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 103, TenantId = Tenant.DefaultId, ModuleId = Module.BachesId, Name = "Hundimiento de calzada", Slug = "hundimiento-calzada", IconKey = "road", DisplayOrder = 30, IsActive = true, CreatedAt = SeedDate },
            new Category { Id = 104, TenantId = Tenant.DefaultId, ModuleId = Module.BachesId, Name = "Otro", Slug = "otro-baches", IconKey = "warning", DisplayOrder = 90, IsActive = true, CreatedAt = SeedDate }
        );
    }
}
