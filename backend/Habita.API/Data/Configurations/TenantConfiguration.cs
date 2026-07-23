using Habita.API.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Habita.API.Data.Configurations;

public class TenantConfiguration : IEntityTypeConfiguration<Tenant>
{
    // Fecha de seed fija para que HasData sea determinístico entre migraciones.
    private static readonly DateTime SeedDate = new(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);

    public void Configure(EntityTypeBuilder<Tenant> builder)
    {
        builder.ToTable("Tenants");
        builder.HasKey(t => t.Id);

        builder.Property(t => t.Slug).IsRequired().HasMaxLength(60);
        builder.Property(t => t.Name).IsRequired().HasMaxLength(120);

        builder.HasIndex(t => t.Slug).IsUnique();

        // Tenant #1 = el proyecto actual (Resistencia/UTN). Todo lo existente migra a este tenant.
        builder.HasData(
            new Tenant
            {
                Id = Tenant.DefaultId, Slug = "resistencia",
                Name = "Municipalidad de Resistencia", IsActive = true, CreatedAt = SeedDate,
            });
    }
}
