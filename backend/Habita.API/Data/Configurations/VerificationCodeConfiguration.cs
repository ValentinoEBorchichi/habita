using Habita.API.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Habita.API.Data.Configurations;

public class VerificationCodeConfiguration : IEntityTypeConfiguration<VerificationCode>
{
    public void Configure(EntityTypeBuilder<VerificationCode> builder)
    {
        builder.ToTable("VerificationCodes");
        builder.HasKey(v => v.Id);

        builder.Property(v => v.Channel).HasConversion<string>().HasMaxLength(16);
        builder.Property(v => v.Target).IsRequired().HasMaxLength(320);
        builder.Property(v => v.CodeHash).IsRequired().HasMaxLength(64);

        // Un código activo por destino; RequestCode inserta o actualiza esta fila.
        builder.HasIndex(v => new { v.Channel, v.Target }).IsUnique();
    }
}
