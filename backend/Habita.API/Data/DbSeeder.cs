using Habita.API.Models;
using Habita.API.Models.Enums;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Habita.API.Data;

/// <summary>
/// Development seeding for data that cannot live in migration HasData:
/// Identity roles, hashed users, and FK-bound alerts.
/// Lookup tables (FaunaCategories, Organizations) are seeded via migrations.
/// </summary>
public static class DbSeeder
{
    public static async Task SeedAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<User>>();
        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();

        await db.Database.MigrateAsync();

        // FaunaCategories were seeded via HasData with explicit ids (1–23). On Postgres the
        // identity sequence can still sit at 1, so the first Authority-created category would
        // collide on the PK. Advance the sequence past MAX(Id). (SQLite/tests don't need this.)
        if (db.Database.ProviderName?.Contains("Npgsql") == true)
        {
            await db.Database.ExecuteSqlRawAsync(
                "SELECT setval(pg_get_serial_sequence('\"FaunaCategories\"', 'Id'), " +
                "(SELECT COALESCE(MAX(\"Id\"), 1) FROM \"FaunaCategories\"))");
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

        if (!await db.Alerts.AnyAsync())
        {
            var now = DateTime.UtcNow;
            db.Alerts.AddRange(
                new Alert
                {
                    Id = Guid.NewGuid(), ReporterId = citizen.Id, CategoryId = 4,
                    Priority = Priority.High, Status = AlertStatus.Verified,
                    Latitude = -27.4512, Longitude = -58.9866,
                    Address = "Av. 9 de Julio 1200, Resistencia",
                    Description = "Serpiente grande cerca de la plaza central.",
                    ConfirmationsCount = 3, CreatedAt = now, UpdatedAt = now
                },
                new Alert
                {
                    Id = Guid.NewGuid(), ReporterId = citizen.Id, CategoryId = 2,
                    Priority = Priority.Medium, Status = AlertStatus.Pending,
                    Latitude = -27.4602, Longitude = -58.9750,
                    Address = "Barrio Güiraldes, Resistencia",
                    Description = "Mono carayá entre los árboles de la vereda.",
                    CreatedAt = now, UpdatedAt = now
                },
                new Alert
                {
                    Id = Guid.NewGuid(), ReporterId = citizen.Id, CategoryId = 3,
                    Priority = Priority.Low, Status = AlertStatus.InProgress,
                    Latitude = -27.4400, Longitude = -58.9900,
                    Address = "Costanera, Resistencia",
                    Description = "Carpincho cruzando la calle hacia el río.",
                    ConfirmationsCount = 1, CreatedAt = now, UpdatedAt = now
                });

            await db.SaveChangesAsync();
        }

        await TopUpAlertsAsync(db, citizen, targetTotal: 60);
    }

    /// <summary>
    /// Ensures there are at least <paramref name="targetTotal"/> alerts so the paged listing (§3.5)
    /// has enough data to demo. Adds only the difference (never resets), so real test data is kept.
    /// Deterministic (fixed RNG seed) → stable coordinates/timestamps across runs. Alerts are spread
    /// over the last ~two months with varied category / priority / status, around Resistencia.
    /// </summary>
    private static async Task TopUpAlertsAsync(AppDbContext db, User citizen, int targetTotal)
    {
        var current = await db.Alerts.CountAsync();
        if (current >= targetTotal)
            return;

        var categoryIds = await db.FaunaCategories
            .Where(c => c.IsActive).Select(c => c.Id).ToListAsync();
        if (categoryIds.Count == 0)
            return;

        // Non-Cancelled statuses only (Cancelled reads as gone everywhere).
        var statuses = new[]
        {
            AlertStatus.Pending, AlertStatus.Verified, AlertStatus.InProgress,
            AlertStatus.Resolved, AlertStatus.False,
        };
        var priorities = new[] { Priority.Low, Priority.Medium, Priority.High };
        var barrios = new[]
        {
            "Centro", "Villa Ángela", "Güiraldes", "San Cayetano", "Villa Don Rico",
            "España", "Los Teros", "Provincias Unidas", "Mate Cosido", "Villa Prosperidad",
        };

        // Resistencia city center; alerts scatter within a few km of it.
        const double baseLat = -27.4514;
        const double baseLng = -58.9867;

        var rng = new Random(20260702); // fixed seed → deterministic seed data
        var now = DateTime.UtcNow;
        var toCreate = targetTotal - current;
        var batch = new List<Alert>(toCreate);

        for (var i = 0; i < toCreate; i++)
        {
            var status = statuses[rng.Next(statuses.Length)];
            // Confirmations coherent with the status (Verified needs ≥ 3; §7 threshold).
            var confirmations = status switch
            {
                AlertStatus.Verified => rng.Next(3, 6),
                AlertStatus.InProgress or AlertStatus.Resolved => rng.Next(1, 4),
                _ => rng.Next(0, 2),
            };
            var falseCount = status == AlertStatus.False ? rng.Next(2, 4) : 0;

            // ~1 in 5 alerts is a guest report (null reporter + synthetic anonymous id).
            var isGuest = rng.Next(5) == 0;

            // Spread over ~60 days, distinct timestamps.
            var createdAt = now.AddDays(-rng.Next(0, 60)).AddMinutes(-rng.Next(0, 1440)).AddSeconds(-i);

            batch.Add(new Alert
            {
                Id = Guid.NewGuid(),
                ReporterId = isGuest ? null : citizen.Id,
                AnonymousReporterId = isGuest ? $"seed-guest-{i}" : null,
                CategoryId = categoryIds[rng.Next(categoryIds.Count)],
                Priority = priorities[rng.Next(priorities.Length)],
                Status = status,
                Latitude = baseLat + (rng.NextDouble() - 0.5) * 0.10,  // ≈ ±5.5 km
                Longitude = baseLng + (rng.NextDouble() - 0.5) * 0.10,
                Address = $"Calle {rng.Next(100, 2500)}, Barrio {barrios[rng.Next(barrios.Length)]}, Resistencia",
                Description = "Avistamiento reportado por un vecino de la zona.",
                ConfirmationsCount = confirmations,
                FalseCount = falseCount,
                CreatedAt = createdAt,
                UpdatedAt = createdAt,
            });
        }

        db.Alerts.AddRange(batch);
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
