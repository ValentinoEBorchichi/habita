using Habita.API.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Habita.API.Data.Configurations;

public class ModuleConfiguration : IEntityTypeConfiguration<Module>
{
    // Fecha de seed fija para que HasData sea determinístico entre migraciones.
    private static readonly DateTime SeedDate = new(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);

    public void Configure(EntityTypeBuilder<Module> builder)
    {
        builder.ToTable("Modules");
        builder.HasKey(m => m.Id);

        builder.Property(m => m.Key).IsRequired().HasMaxLength(40);
        builder.Property(m => m.Name).IsRequired().HasMaxLength(80);

        builder.HasIndex(m => m.Key).IsUnique();
        builder.HasIndex(m => m.IsActive);

        // Fauna fue el primer módulo real; Baches es el segundo (Bloque D), valida que el
        // diseño Module/Category/Report + metadata JSONB aguanta un módulo nuevo sin fricción.
        builder.HasData(
            new Module
            {
                Id = Module.FaunaId, Key = "fauna", Name = "Fauna urbana",
                IsActive = true, DisplayOrder = 10, CreatedAt = SeedDate,
            },
            new Module
            {
                Id = Module.BachesId, Key = "baches", Name = "Baches y calzada",
                IsActive = true, DisplayOrder = 20, CreatedAt = SeedDate,
            });
    }
}
