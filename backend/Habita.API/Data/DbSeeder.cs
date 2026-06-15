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
                    DangerLevel = DangerLevel.High, Status = AlertStatus.Verified,
                    Latitude = -27.4512, Longitude = -58.9866,
                    Address = "Av. 9 de Julio 1200, Resistencia",
                    Description = "Serpiente grande cerca de la plaza central.",
                    ConfirmationsCount = 3, CreatedAt = now, UpdatedAt = now
                },
                new Alert
                {
                    Id = Guid.NewGuid(), ReporterId = citizen.Id, CategoryId = 2,
                    DangerLevel = DangerLevel.Medium, Status = AlertStatus.Pending,
                    Latitude = -27.4602, Longitude = -58.9750,
                    Address = "Barrio Güiraldes, Resistencia",
                    Description = "Mono carayá entre los árboles de la vereda.",
                    CreatedAt = now, UpdatedAt = now
                },
                new Alert
                {
                    Id = Guid.NewGuid(), ReporterId = citizen.Id, CategoryId = 3,
                    DangerLevel = DangerLevel.Low, Status = AlertStatus.InProgress,
                    Latitude = -27.4400, Longitude = -58.9900,
                    Address = "Costanera, Resistencia",
                    Description = "Carpincho cruzando la calle hacia el río.",
                    ConfirmationsCount = 1, CreatedAt = now, UpdatedAt = now
                });

            await db.SaveChangesAsync();
        }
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
