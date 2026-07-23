using Habita.API.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Habita.API.Data.Configurations;

public class ReportStatusLogConfiguration : IEntityTypeConfiguration<ReportStatusLog>
{
    public void Configure(EntityTypeBuilder<ReportStatusLog> builder)
    {
        builder.ToTable("ReportStatusLogs");
        builder.HasKey(l => l.Id);

        builder.Property(l => l.NewStatus).HasConversion<string>().HasMaxLength(16);
        builder.Property(l => l.InternalNote).HasMaxLength(1000);

        builder.HasIndex(l => l.ReportId);

        builder.HasOne(l => l.Report)
            .WithMany(a => a.StatusLogs)
            .HasForeignKey(l => l.ReportId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(l => l.Authority)
            .WithMany()
            .HasForeignKey(l => l.AuthorityId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
