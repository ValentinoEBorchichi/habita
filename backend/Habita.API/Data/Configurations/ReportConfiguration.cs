using Habita.API.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Habita.API.Data.Configurations;

public class ReportConfiguration : IEntityTypeConfiguration<Report>
{
    public void Configure(EntityTypeBuilder<Report> builder)
    {
        builder.ToTable("Reports");
        builder.HasKey(a => a.Id);

        builder.Property(a => a.Priority).HasConversion<string>().HasMaxLength(16);
        builder.Property(a => a.Status).HasConversion<string>().HasMaxLength(16);
        builder.Property(a => a.AnonymousReporterId).HasMaxLength(450);
        builder.Property(a => a.Address).IsRequired().HasMaxLength(300);
        builder.Property(a => a.Description).HasMaxLength(1000);
        builder.Property(a => a.PhotoUrl).HasMaxLength(500);

        // Metadata de módulo como JSONB (Postgres valida el JSON y permite indexarlo a futuro).
        // SQLite (tests) ignora el tipo y lo guarda como texto — mismo comportamiento funcional.
        builder.Property(a => a.MetadataJson).HasColumnName("Metadata").HasColumnType("jsonb");

        builder.HasIndex(a => new { a.Latitude, a.Longitude });
        builder.HasIndex(a => a.Status);
        builder.HasIndex(a => a.CreatedAt);
        builder.HasIndex(a => a.ReporterId);
        builder.HasIndex(a => a.TenantId);

        // Tenant dueño (Bloque B); no se borra un tenant con reportes colgando.
        builder.HasOne<Tenant>()
            .WithMany()
            .HasForeignKey(a => a.TenantId)
            .OnDelete(DeleteBehavior.Restrict);

        // Opcional: las alertas creadas por invitados no tienen fila de reportante.
        builder.HasOne(a => a.Reporter)
            .WithMany()
            .HasForeignKey(a => a.ReporterId)
            .IsRequired(false)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(a => a.Category)
            .WithMany(c => c.Reports)
            .HasForeignKey(a => a.CategoryId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(a => a.Organization)
            .WithMany(o => o.Reports)
            .HasForeignKey(a => a.OrganizationId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}
