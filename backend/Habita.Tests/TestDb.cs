using Habita.API.Data;
using Habita.API.Models;
using Habita.API.Models.Enums;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace Habita.Tests;

/// <summary>
/// Builds an AppDbContext backed by a fresh in-memory SQLite database. SQLite (unlike the
/// EF InMemory provider) enforces UNIQUE indexes, which the validation/follow rules rely on.
/// The connection is kept open for the lifetime of the context.
/// </summary>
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

    /// <summary>Inserts a minimal Identity user row (reporters / validators need an FK target).</summary>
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

    /// <summary>Inserts a Pending alert for the given reporter (null = guest). Pass
    /// <paramref name="anonymousReporterId"/> to simulate a guest-created alert.</summary>
    public Alert AddAlert(
        string? reporterId, AlertStatus status = AlertStatus.Pending, string? anonymousReporterId = null)
    {
        var categoryId = Db.FaunaCategories.Where(c => c.IsActive).Select(c => c.Id).First();
        var now = DateTime.UtcNow;
        var alert = new Alert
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
        Db.Alerts.Add(alert);
        Db.SaveChanges();
        return alert;
    }

    public int ReputationOf(string userId)
        => Db.Users.AsNoTracking().Single(u => u.Id == userId).ReputationPoints;

    public AlertStatus StatusOf(Guid alertId)
        => Db.Alerts.AsNoTracking().Single(a => a.Id == alertId).Status;

    public void Dispose()
    {
        Db.Dispose();
        _connection.Dispose();
    }
}
