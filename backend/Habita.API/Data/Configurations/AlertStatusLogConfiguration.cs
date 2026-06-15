using Habita.API.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Habita.API.Data.Configurations;

public class AlertStatusLogConfiguration : IEntityTypeConfiguration<AlertStatusLog>
{
    public void Configure(EntityTypeBuilder<AlertStatusLog> builder)
    {
        builder.ToTable("AlertStatusLogs");
        builder.HasKey(l => l.Id);

        builder.Property(l => l.NewStatus).HasConversion<string>().HasMaxLength(16);
        builder.Property(l => l.InternalNote).HasMaxLength(1000);

        builder.HasIndex(l => l.AlertId);

        builder.HasOne(l => l.Alert)
            .WithMany(a => a.StatusLogs)
            .HasForeignKey(l => l.AlertId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(l => l.Authority)
            .WithMany()
            .HasForeignKey(l => l.AuthorityId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
