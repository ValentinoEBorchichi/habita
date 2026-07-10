using Habita.API.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Habita.API.Data.Configurations;

public class AlertFollowConfiguration : IEntityTypeConfiguration<AlertFollow>
{
    public void Configure(EntityTypeBuilder<AlertFollow> builder)
    {
        builder.ToTable("AlertFollows");
        builder.HasKey(f => f.Id);

        // Un seguimiento por usuario por alerta.
        builder.HasIndex(f => new { f.AlertId, f.UserId }).IsUnique();

        builder.HasOne(f => f.Alert)
            .WithMany(a => a.Follows)
            .HasForeignKey(f => f.AlertId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(f => f.User)
            .WithMany()
            .HasForeignKey(f => f.UserId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
