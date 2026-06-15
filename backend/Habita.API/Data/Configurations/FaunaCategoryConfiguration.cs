using Habita.API.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Habita.API.Data.Configurations;

public class FaunaCategoryConfiguration : IEntityTypeConfiguration<FaunaCategory>
{
    // Stable seed date so HasData stays deterministic across migrations.
    private static readonly DateTime SeedDate = new(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);

    public void Configure(EntityTypeBuilder<FaunaCategory> builder)
    {
        builder.ToTable("FaunaCategories");
        builder.HasKey(c => c.Id);

        builder.Property(c => c.Name).IsRequired().HasMaxLength(80);
        builder.Property(c => c.Slug).IsRequired().HasMaxLength(80);
        builder.Property(c => c.IconKey).IsRequired().HasMaxLength(60);

        builder.HasIndex(c => c.Slug).IsUnique();
        builder.HasIndex(c => c.IsActive);

        builder.HasData(
            new FaunaCategory { Id = 1, Name = "Yacaré", Slug = "yacare", IconKey = "turtle", DisplayOrder = 1, IsActive = true, CreatedAt = SeedDate },
            new FaunaCategory { Id = 2, Name = "Mono carayá", Slug = "mono-caraya", IconKey = "squirrel", DisplayOrder = 2, IsActive = true, CreatedAt = SeedDate },
            new FaunaCategory { Id = 3, Name = "Carpincho", Slug = "carpincho", IconKey = "rat", DisplayOrder = 3, IsActive = true, CreatedAt = SeedDate },
            new FaunaCategory { Id = 4, Name = "Serpiente", Slug = "serpiente", IconKey = "worm", DisplayOrder = 4, IsActive = true, CreatedAt = SeedDate },
            new FaunaCategory { Id = 5, Name = "Ave", Slug = "ave", IconKey = "bird", DisplayOrder = 5, IsActive = true, CreatedAt = SeedDate },
            new FaunaCategory { Id = 6, Name = "Otro", Slug = "otro", IconKey = "paw-print", DisplayOrder = 6, IsActive = true, CreatedAt = SeedDate }
        );
    }
}
