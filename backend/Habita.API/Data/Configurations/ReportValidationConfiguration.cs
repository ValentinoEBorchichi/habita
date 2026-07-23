using Habita.API.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Habita.API.Data.Configurations;

public class ReportValidationConfiguration : IEntityTypeConfiguration<ReportValidation>
{
    public void Configure(EntityTypeBuilder<ReportValidation> builder)
    {
        builder.ToTable("ReportValidations");
        builder.HasKey(v => v.Id);

        builder.Property(v => v.Vote).HasConversion<string>().HasMaxLength(16);

        // Un voto por usuario por alerta.
        builder.HasIndex(v => new { v.ReportId, v.UserId }).IsUnique();

        builder.HasOne(v => v.Report)
            .WithMany(a => a.Validations)
            .HasForeignKey(v => v.ReportId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(v => v.User)
            .WithMany()
            .HasForeignKey(v => v.UserId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
