using Habita.API.Infrastructure.Tenancy;
using Habita.API.Models;
using Habita.API.Models.Enums;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Habita.API.Data;

// Seed de desarrollo para datos que no pueden ir en el HasData de las migraciones:
// roles de Identity, usuarios con contraseña y alertas con FK. Las tablas de lookup
// (Tenants, Modules, Categories, Organizations) se cargan por migraciones.
public static class DbSeeder
{
    public static async Task SeedAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        // Contexto en MODO SISTEMA (Bloque B): el provider de request (HttpContextTenantProvider)
        // sin un HttpContext sería fail-closed (tenant 0) y las lecturas de Reports/Categories
        // saldrían vacías. Se construye a mano con SystemTenantProvider para ver/sembrar todos los
        // tenants. El UserManager sigue usando su propio contexto de DI (Users no tiene filtro global,
        // así que funciona igual).
        var options = scope.ServiceProvider.GetRequiredService<DbContextOptions<AppDbContext>>();
        using var db = new AppDbContext(options, new SystemTenantProvider());
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<User>>();
        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();

        await db.Database.MigrateAsync();

        // Categories se cargó con ids explícitos (1–23). En Postgres la secuencia puede
        // seguir en 1 y la primera categoría creada por una autoridad chocaría en la PK. Se
        // avanza la secuencia más allá del MAX(Id). (SQLite/tests no lo necesitan.)
        if (db.Database.ProviderName?.Contains("Npgsql") == true)
        {
            await db.Database.ExecuteSqlRawAsync(
                "SELECT setval(pg_get_serial_sequence('\"Categories\"', 'Id'), " +
                "(SELECT COALESCE(MAX(\"Id\"), 1) FROM \"Categories\"))");
        }

        foreach (var role in new[] { "Anonymous", "Citizen", "Authority" })
        {
            if (!await roleManager.RoleExistsAsync(role))
                await roleManager.CreateAsync(new IdentityRole(role));
        }

        var authority = await EnsureUserAsync(
            userManager, "autoridad@habita.com", "Admin1234!",
            "Autoridad Habita", UserRole.Authority, "Authority");

        var citizen = await EnsureUserAsync(
            userManager, "vecino@habita.com", "Vecino1234!",
            "Vecino Demo", UserRole.Citizen, "Citizen", zone: "Centro");

        if (!await db.Reports.AnyAsync())
        {
            var now = DateTime.UtcNow;
            db.Reports.AddRange(
                new Report
                {
                    Id = Guid.NewGuid(), TenantId = Tenant.DefaultId, ReporterId = citizen.Id, CategoryId = 4,
                    Priority = Priority.High, Status = ReportStatus.Verified,
                    Latitude = -27.4512, Longitude = -58.9866,
                    Address = "Av. 9 de Julio 1200, Resistencia",
                    Description = "Serpiente grande cerca de la plaza central.",
                    ConfirmationsCount = 3, CreatedAt = now, UpdatedAt = now
                },
                new Report
                {
                    Id = Guid.NewGuid(), TenantId = Tenant.DefaultId, ReporterId = citizen.Id, CategoryId = 2,
                    Priority = Priority.Medium, Status = ReportStatus.Pending,
                    Latitude = -27.4602, Longitude = -58.9750,
                    Address = "Barrio Güiraldes, Resistencia",
                    Description = "Mono carayá entre los árboles de la vereda.",
                    CreatedAt = now, UpdatedAt = now
                },
                new Report
                {
                    Id = Guid.NewGuid(), TenantId = Tenant.DefaultId, ReporterId = citizen.Id, CategoryId = 3,
                    Priority = Priority.Low, Status = ReportStatus.InProgress,
                    Latitude = -27.4400, Longitude = -58.9900,
                    Address = "Costanera, Resistencia",
                    Description = "Carpincho cruzando la calle hacia el río.",
                    ConfirmationsCount = 1, CreatedAt = now, UpdatedAt = now
                });

            await db.SaveChangesAsync();
        }

        await TopUpReportsAsync(db, citizen, targetTotal: 60);
    }

    // Garantiza al menos targetTotal alertas para que el listado paginado tenga datos de demo.
    // Solo agrega la diferencia (nunca resetea). Determinístico (semilla fija de RNG), con alertas
    // repartidas en los últimos ~dos meses, categoría/prioridad/estado variados, alrededor de Resistencia.
    private static async Task TopUpReportsAsync(AppDbContext db, User citizen, int targetTotal)
    {
        var current = await db.Reports.CountAsync();
        if (current >= targetTotal)
            return;

        var categoryIds = await db.Categories
            .Where(c => c.IsActive).Select(c => c.Id).ToListAsync();
        if (categoryIds.Count == 0)
            return;

        // Solo estados no cancelados (Cancelled se ve como inexistente en todos lados).
        var statuses = new[]
        {
            ReportStatus.Pending, ReportStatus.Verified, ReportStatus.InProgress,
            ReportStatus.Resolved, ReportStatus.False,
        };
        var priorities = new[] { Priority.Low, Priority.Medium, Priority.High };
        var barrios = new[]
        {
            "Centro", "Villa Ángela", "Güiraldes", "San Cayetano", "Villa Don Rico",
            "España", "Los Teros", "Provincias Unidas", "Mate Cosido", "Villa Prosperidad",
        };

        // Centro de Resistencia; las alertas se dispersan a unos pocos km.
        const double baseLat = -27.4514;
        const double baseLng = -58.9867;

        var rng = new Random(20260702); // semilla fija → datos de seed determinísticos
        var now = DateTime.UtcNow;
        var toCreate = targetTotal - current;
        var batch = new List<Report>(toCreate);

        for (var i = 0; i < toCreate; i++)
        {
            var status = statuses[rng.Next(statuses.Length)];
            // Confirmaciones coherentes con el estado (Verified necesita ≥ 3).
            var confirmations = status switch
            {
                ReportStatus.Verified => rng.Next(3, 6),
                ReportStatus.InProgress or ReportStatus.Resolved => rng.Next(1, 4),
                _ => rng.Next(0, 2),
            };
            var falseCount = status == ReportStatus.False ? rng.Next(2, 4) : 0;

            // ~1 de cada 5 alertas es de invitado (reporter null + id anónimo sintético).
            var isGuest = rng.Next(5) == 0;

            // Repartidas en ~60 días, con timestamps distintos.
            var createdAt = now.AddDays(-rng.Next(0, 60)).AddMinutes(-rng.Next(0, 1440)).AddSeconds(-i);

            batch.Add(new Report
            {
                Id = Guid.NewGuid(),
                TenantId = Tenant.DefaultId,
                ReporterId = isGuest ? null : citizen.Id,
                AnonymousReporterId = isGuest ? $"seed-guest-{i}" : null,
                CategoryId = categoryIds[rng.Next(categoryIds.Count)],
                Priority = priorities[rng.Next(priorities.Length)],
                Status = status,
                Latitude = baseLat + (rng.NextDouble() - 0.5) * 0.10,  // ≈ ±5,5 km
                Longitude = baseLng + (rng.NextDouble() - 0.5) * 0.10,
                Address = $"Calle {rng.Next(100, 2500)}, Barrio {barrios[rng.Next(barrios.Length)]}, Resistencia",
                Description = "Avistamiento reportado por un vecino de la zona.",
                ConfirmationsCount = confirmations,
                FalseCount = falseCount,
                CreatedAt = createdAt,
                UpdatedAt = createdAt,
            });
        }

        db.Reports.AddRange(batch);
        await db.SaveChangesAsync();
    }

    private static async Task<User> EnsureUserAsync(
        UserManager<User> userManager, string email, string password,
        string displayName, UserRole role, string roleName, string? zone = null)
    {
        var user = await userManager.FindByEmailAsync(email);
        if (user is not null)
            return user;

        user = new User
        {
            UserName = email,
            Email = email,
            EmailConfirmed = true,
            DisplayName = displayName,
            Zone = zone,
            Role = role,
            TenantId = Tenant.DefaultId, // seed = Tenant #1 (Resistencia); User no es ITenantOwned
            CreatedAt = DateTime.UtcNow
        };

        var result = await userManager.CreateAsync(user, password);
        if (!result.Succeeded)
        {
            var errors = string.Join("; ", result.Errors.Select(e => e.Description));
            throw new InvalidOperationException($"Failed to seed user {email}: {errors}");
        }

        await userManager.AddToRoleAsync(user, roleName);
        return user;
    }
}
