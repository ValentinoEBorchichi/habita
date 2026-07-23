using Habita.API.Data;
using Habita.API.Models;
using Habita.API.Models.Enums;
using Microsoft.AspNetCore.Identity;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace Habita.Tests;

// Construye un AppDbContext sobre una base SQLite en memoria nueva. SQLite (a diferencia del
// proveedor EF InMemory) hace cumplir los índices únicos, de los que dependen las reglas de
// validación/seguimiento. La conexión se mantiene abierta mientras viva el contexto.
public sealed class TestDb : IDisposable
{
    private readonly SqliteConnection _connection;
    public AppDbContext Db { get; }

    public TestDb()
    {
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();

        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlite(_connection)
            .Options;

        Db = new AppDbContext(options);
        Db.Database.EnsureCreated(); // applies the model + HasData seed (categories, organizations)
    }

    // Inserta una fila mínima de usuario Identity (los reportantes/validadores necesitan un destino de FK).
    public User AddUser(string displayName, int reputation = 0)
    {
        var user = new User
        {
            Id = Guid.NewGuid().ToString(),
            UserName = $"{Guid.NewGuid():N}@test.local",
            Email = $"{Guid.NewGuid():N}@test.local",
            DisplayName = displayName,
            ReputationPoints = reputation,
            Role = UserRole.Citizen,
            CreatedAt = DateTime.UtcNow,
        };
        Db.Users.Add(user);
        Db.SaveChanges();
        return user;
    }

    // Inserta una alerta Pending para el reportante dado (null = invitado). Pasar
    // anonymousReporterId para simular una alerta creada por un invitado.
    public Report AddReport(
        string? reporterId, ReportStatus status = ReportStatus.Pending, string? anonymousReporterId = null)
    {
        var categoryId = Db.Categories.Where(c => c.IsActive).Select(c => c.Id).First();
        var now = DateTime.UtcNow;
        var report = new Report
        {
            Id = Guid.NewGuid(),
            ReporterId = reporterId,
            AnonymousReporterId = anonymousReporterId,
            CategoryId = categoryId,
            Priority = Priority.High,
            Status = status,
            Latitude = -27.45,
            Longitude = -58.98,
            Address = "Test 123, Resistencia",
            CreatedAt = now,
            UpdatedAt = now,
        };
        Db.Reports.Add(report);
        Db.SaveChanges();
        return report;
    }

    // Inserta un usuario y lo asocia al rol dado en AspNetUserRoles/AspNetRoles, escribiendo
    // directo por EF (sin UserManager/RoleManager, como el resto de este fixture). Necesario
    // para probar lecturas que resuelven destinatarios por rol (ej. NotificationService).
    public User AddUserWithRole(string displayName, UserRole role)
    {
        var user = new User
        {
            Id = Guid.NewGuid().ToString(),
            UserName = $"{Guid.NewGuid():N}@test.local",
            Email = $"{Guid.NewGuid():N}@test.local",
            DisplayName = displayName,
            Role = role,
            CreatedAt = DateTime.UtcNow,
        };
        Db.Users.Add(user);

        var roleName = role.ToString();
        var identityRole = Db.Roles.FirstOrDefault(r => r.Name == roleName);
        if (identityRole is null)
        {
            identityRole = new IdentityRole(roleName) { NormalizedName = roleName.ToUpperInvariant() };
            Db.Roles.Add(identityRole);
        }
        Db.SaveChanges();

        Db.UserRoles.Add(new IdentityUserRole<string> { UserId = user.Id, RoleId = identityRole.Id });
        Db.SaveChanges();
        return user;
    }

    public int ReputationOf(string userId)
        => Db.Users.AsNoTracking().Single(u => u.Id == userId).ReputationPoints;

    public ReportStatus StatusOf(Guid reportId)
        => Db.Reports.AsNoTracking().Single(a => a.Id == reportId).Status;

    public void Dispose()
    {
        Db.Dispose();
        _connection.Dispose();
    }
}
