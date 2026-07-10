using Habita.API.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Habita.API.Data.Configurations;

public class AlertValidationConfiguration : IEntityTypeConfiguration<AlertValidation>
{
    public void Configure(EntityTypeBuilder<AlertValidation> builder)
    {
        builder.ToTable("AlertValidations");
        builder.HasKey(v => v.Id);

        builder.Property(v => v.Vote).HasConversion<string>().HasMaxLength(16);

        // Un voto por usuario por alerta.
        builder.HasIndex(v => new { v.AlertId, v.UserId }).IsUnique();

        builder.HasOne(v => v.Alert)
            .WithMany(a => a.Validations)
            .HasForeignKey(v => v.AlertId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(v => v.User)
            .WithMany()
            .HasForeignKey(v => v.UserId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
