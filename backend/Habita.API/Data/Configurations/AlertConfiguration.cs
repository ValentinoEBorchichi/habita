using Habita.API.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Habita.API.Data.Configurations;

public class AlertConfiguration : IEntityTypeConfiguration<Alert>
{
    public void Configure(EntityTypeBuilder<Alert> builder)
    {
        builder.ToTable("Alerts");
        builder.HasKey(a => a.Id);

        builder.Property(a => a.Priority).HasConversion<string>().HasMaxLength(16);
        builder.Property(a => a.Status).HasConversion<string>().HasMaxLength(16);
        builder.Property(a => a.AnonymousReporterId).HasMaxLength(450);
        builder.Property(a => a.Address).IsRequired().HasMaxLength(300);
        builder.Property(a => a.Description).HasMaxLength(1000);
        builder.Property(a => a.PhotoUrl).HasMaxLength(500);

        builder.HasIndex(a => new { a.Latitude, a.Longitude });
        builder.HasIndex(a => a.Status);
        builder.HasIndex(a => a.CreatedAt);
        builder.HasIndex(a => a.ReporterId);

        // Opcional: las alertas creadas por invitados no tienen fila de reportante.
        builder.HasOne(a => a.Reporter)
            .WithMany()
            .HasForeignKey(a => a.ReporterId)
            .IsRequired(false)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(a => a.Category)
            .WithMany(c => c.Alerts)
            .HasForeignKey(a => a.CategoryId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(a => a.Organization)
            .WithMany(o => o.Alerts)
            .HasForeignKey(a => a.OrganizationId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}
