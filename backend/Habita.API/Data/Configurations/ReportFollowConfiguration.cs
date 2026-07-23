using Habita.API.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Habita.API.Data.Configurations;

public class ReportFollowConfiguration : IEntityTypeConfiguration<ReportFollow>
{
    public void Configure(EntityTypeBuilder<ReportFollow> builder)
    {
        builder.ToTable("ReportFollows");
        builder.HasKey(f => f.Id);

        // Un seguimiento por usuario por alerta.
        builder.HasIndex(f => new { f.ReportId, f.UserId }).IsUnique();

        builder.HasOne(f => f.Report)
            .WithMany(a => a.Follows)
            .HasForeignKey(f => f.ReportId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(f => f.User)
            .WithMany()
            .HasForeignKey(f => f.UserId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
