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

        // Camino A: this table now covers domestic / road / wildlife animals, not just
        // dangerous fauna. IconKey is a REAL lucide-react-native@1.17.0 icon name.
        // Legend on the match quality:
        //   ✅ own icon · ◑ approximate real icon · ⚠️ generic fallback (no own icon in Lucide)
        // DisplayOrder groups visually: mascotas 10s · granja/ruta 20s · silvestres 30s-40s · otro 90.
        // Existing ids 1-6 are kept (dev seed alerts reference CategoryId 2/3/4); new rows start at 7.
        builder.HasData(
            // 🐾 Mascotas / domésticos
            new FaunaCategory { Id = 7,  Name = "Perro", Slug = "perro", IconKey = "dog", DisplayOrder = 10, IsActive = true, CreatedAt = SeedDate },             // ✅ dog
            new FaunaCategory { Id = 8,  Name = "Gato", Slug = "gato", IconKey = "cat", DisplayOrder = 11, IsActive = true, CreatedAt = SeedDate },                // ✅ cat
            new FaunaCategory { Id = 9,  Name = "Conejo", Slug = "conejo", IconKey = "rabbit", DisplayOrder = 12, IsActive = true, CreatedAt = SeedDate },         // ✅ rabbit
            new FaunaCategory { Id = 10, Name = "Gallina", Slug = "gallina", IconKey = "egg", DisplayOrder = 13, IsActive = true, CreatedAt = SeedDate },          // ⚠️ no hen → egg (ave de corral)
            new FaunaCategory { Id = 11, Name = "Pájaro doméstico", Slug = "pajaro-domestico", IconKey = "bird", DisplayOrder = 14, IsActive = true, CreatedAt = SeedDate }, // ✅ bird

            // 🐎 Granja / ruta
            new FaunaCategory { Id = 12, Name = "Caballo", Slug = "caballo", IconKey = "paw-print", DisplayOrder = 20, IsActive = true, CreatedAt = SeedDate },    // ⚠️ no horse
            new FaunaCategory { Id = 13, Name = "Vaca", Slug = "vaca", IconKey = "milk", DisplayOrder = 21, IsActive = true, CreatedAt = SeedDate },               // ⚠️ no cow → milk (lechera)
            new FaunaCategory { Id = 14, Name = "Chancho", Slug = "chancho", IconKey = "piggy-bank", DisplayOrder = 22, IsActive = true, CreatedAt = SeedDate },   // ⚠️ no pig → piggy-bank (con forma de cerdo)
            new FaunaCategory { Id = 15, Name = "Cabra", Slug = "cabra", IconKey = "paw-print", DisplayOrder = 23, IsActive = true, CreatedAt = SeedDate },        // ⚠️ no goat
            new FaunaCategory { Id = 16, Name = "Oveja", Slug = "oveja", IconKey = "paw-print", DisplayOrder = 24, IsActive = true, CreatedAt = SeedDate },        // ⚠️ no sheep

            // 🐊 Fauna silvestre (zona NEA). Ids 1-5 existentes reubicados acá vía UpdateData abajo.
            new FaunaCategory { Id = 1,  Name = "Yacaré", Slug = "yacare", IconKey = "fish", DisplayOrder = 30, IsActive = true, CreatedAt = SeedDate },           // ⚠️ no caimán → fish (animal de agua). antes turtle
            new FaunaCategory { Id = 3,  Name = "Carpincho", Slug = "carpincho", IconKey = "rat", DisplayOrder = 31, IsActive = true, CreatedAt = SeedDate },      // ◑ mayor roedor → rat
            new FaunaCategory { Id = 2,  Name = "Mono carayá", Slug = "mono-caraya", IconKey = "squirrel", DisplayOrder = 32, IsActive = true, CreatedAt = SeedDate }, // ⚠️ no monkey → squirrel (arborícola)
            new FaunaCategory { Id = 4,  Name = "Serpiente", Slug = "serpiente", IconKey = "worm", DisplayOrder = 33, IsActive = true, CreatedAt = SeedDate },     // ⚠️ no snake → worm (alargado)
            new FaunaCategory { Id = 17, Name = "Lagarto (overo)", Slug = "lagarto", IconKey = "paw-print", DisplayOrder = 34, IsActive = true, CreatedAt = SeedDate }, // ⚠️ no lizard
            new FaunaCategory { Id = 18, Name = "Zorro", Slug = "zorro", IconKey = "paw-print", DisplayOrder = 35, IsActive = true, CreatedAt = SeedDate },        // ⚠️ no fox (dog ya es Perro)
            new FaunaCategory { Id = 19, Name = "Comadreja", Slug = "comadreja", IconKey = "mouse", DisplayOrder = 36, IsActive = true, CreatedAt = SeedDate },    // ⚠️ mamífero chico → mouse
            new FaunaCategory { Id = 5,  Name = "Ave silvestre", Slug = "ave-silvestre", IconKey = "feather", DisplayOrder = 37, IsActive = true, CreatedAt = SeedDate }, // ◑ feather (distinta de Pájaro doméstico=bird). antes "Ave"/bird
            new FaunaCategory { Id = 20, Name = "Tortuga", Slug = "tortuga", IconKey = "turtle", DisplayOrder = 38, IsActive = true, CreatedAt = SeedDate },       // ✅ turtle
            new FaunaCategory { Id = 21, Name = "Murciélago", Slug = "murcielago", IconKey = "paw-print", DisplayOrder = 39, IsActive = true, CreatedAt = SeedDate }, // ⚠️ no bat
            new FaunaCategory { Id = 22, Name = "Insecto", Slug = "insecto", IconKey = "bug", DisplayOrder = 40, IsActive = true, CreatedAt = SeedDate },          // ✅ bug (abejas/arañas genérico)
            new FaunaCategory { Id = 23, Name = "Alacrán", Slug = "alacran", IconKey = "bug", DisplayOrder = 41, IsActive = true, CreatedAt = SeedDate },          // ⚠️ no scorpion → bug (artrópodo)

            // ⚪ Genérico
            new FaunaCategory { Id = 6,  Name = "Otro", Slug = "otro", IconKey = "paw-print", DisplayOrder = 90, IsActive = true, CreatedAt = SeedDate }           // ✅ paw-print
        );
    }
}
