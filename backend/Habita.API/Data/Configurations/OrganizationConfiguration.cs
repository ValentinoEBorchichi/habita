using Habita.API.Models;
using Habita.API.Models.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Habita.API.Data.Configurations;

public class OrganizationConfiguration : IEntityTypeConfiguration<Organization>
{
    public void Configure(EntityTypeBuilder<Organization> builder)
    {
        builder.ToTable("Organizations");
        builder.HasKey(o => o.Id);

        builder.Property(o => o.Name).IsRequired().HasMaxLength(120);
        builder.Property(o => o.Type).HasConversion<string>().HasMaxLength(32);

        builder.HasIndex(o => o.TenantId);

        // Tenant dueño (Bloque B).
        builder.HasOne<Tenant>()
            .WithMany()
            .HasForeignKey(o => o.TenantId)
            .OnDelete(DeleteBehavior.Restrict);

        // Organismos del Tenant #1 (Resistencia). Otros municipios cargan los suyos.
        builder.HasData(
            new Organization { Id = 1, TenantId = Tenant.DefaultId, Name = "Municipalidad de Resistencia", Type = OrganizationType.Municipality, IsActive = true },
            new Organization { Id = 2, TenantId = Tenant.DefaultId, Name = "Policía del Chaco", Type = OrganizationType.Police, IsActive = true },
            new Organization { Id = 3, TenantId = Tenant.DefaultId, Name = "Zoonosis", Type = OrganizationType.Zoonosis, IsActive = true },
            new Organization { Id = 4, TenantId = Tenant.DefaultId, Name = "Bomberos", Type = OrganizationType.FireDepartment, IsActive = true },
            new Organization { Id = 5, TenantId = Tenant.DefaultId, Name = "Áreas ambientales", Type = OrganizationType.EnvironmentalAgency, IsActive = true }
        );
    }
}
