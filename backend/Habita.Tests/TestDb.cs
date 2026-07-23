using Habita.API.Data;
using Habita.API.Infrastructure.Tenancy;
using Habita.API.Models;
using Habita.API.Models.Enums;
using Microsoft.AspNetCore.Identity;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace Habita.Tests;

// Provider de tenant mutable para tests (Bloque B). Por defecto simula un request del Tenant #1
// (como corre la app real: todo request tiene un tenant), para que los tests que no conocen
// tenancy sigan andando sin cambios — sus datos son todos del Tenant #1 y el filtro los deja ver.
// Los tests de aislamiento usan UseSystem() para sembrar varios tenants y UseTenant(n) para
// confirmar que uno no ve nada del otro.
public sealed class TestTenantProvider : ITenantProvider
{
    public int TenantId { get; set; } = Habita.API.Models.Tenant.DefaultId;
    public bool IsSystem { get; set; }

    // Cambia a "modo request" de un tenant concreto (aplica el filtro global por ese tenant).
    public void UseTenant(int tenantId)
    {
        TenantId = tenantId;
        IsSystem = false;
    }

    // Vuelve a modo sistema (sin filtro): para sembrar datos de varios tenants en un mismo test.
    public void UseSystem()
    {
        TenantId = 0;
        IsSystem = true;
    }
}

// Construye un AppDbContext sobre una base SQLite en memoria nueva. SQLite (a diferencia del
// proveedor EF InMemory) hace cumplir los índices únicos, de los que dependen las reglas de
// validación/seguimiento. La conexión se mantiene abierta mientras viva el contexto.
public sealed class TestDb : IDisposable
{
    private readonly SqliteConnection _connection;
    public AppDbContext Db { get; }

    // Expuesto para los tests de aislamiento: cambia el tenant "actual" del contexto en vivo.
    public TestTenantProvider Tenant { get; } = new();

    public TestDb()
    {
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();

        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlite(_connection)
            .Options;

        Db = new AppDbContext(options, Tenant);
        Db.Database.EnsureCreated(); // applies the model + HasData seed (tenant, categories, organizations)
    }

    // Inserta una fila mínima de usuario Identity (los reportantes/validadores necesitan un destino de FK).
    // tenantId (Bloque B): User no es ITenantOwned, se setea a mano; default Tenant #1.
    public User AddUser(string displayName, int reputation = 0, int tenantId = Habita.API.Models.Tenant.DefaultId)
    {
        var user = new User
        {
            Id = Guid.NewGuid().ToString(),
            UserName = $"{Guid.NewGuid():N}@test.local",
            Email = $"{Guid.NewGuid():N}@test.local",
            DisplayName = displayName,
            ReputationPoints = reputation,
            Role = UserRole.Citizen,
            TenantId = tenantId,
            CreatedAt = DateTime.UtcNow,
        };
        Db.Users.Add(user);
        Db.SaveChanges();
        return user;
    }

    // Inserta una alerta Pending para el reportante dado (null = invitado). Pasar
    // anonymousReporterId para simular una alerta creada por un invitado.
    // tenantId (Bloque B): default Tenant #1. La categoría se busca ignorando el filtro global
    // para que el helper funcione sin importar en qué modo esté el provider del fixture.
    public Report AddReport(
        string? reporterId, ReportStatus status = ReportStatus.Pending, string? anonymousReporterId = null,
        int tenantId = Habita.API.Models.Tenant.DefaultId, int? categoryId = null)
    {
        // En producción report.TenantId == report.Category.TenantId siempre; los tests de aislamiento
        // que crean reportes de otro tenant pasan una categoría de ESE tenant. Por defecto, una del seed.
        categoryId ??= Db.Categories.IgnoreQueryFilters()
            .Where(c => c.IsActive).Select(c => c.Id).First();
        var now = DateTime.UtcNow;
        var report = new Report
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            ReporterId = reporterId,
            AnonymousReporterId = anonymousReporterId,
            CategoryId = categoryId.Value,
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
    // tenantId (Bloque B): default Tenant #1.
    public User AddUserWithRole(string displayName, UserRole role, int tenantId = Habita.API.Models.Tenant.DefaultId)
    {
        var user = new User
        {
            Id = Guid.NewGuid().ToString(),
            UserName = $"{Guid.NewGuid():N}@test.local",
            Email = $"{Guid.NewGuid():N}@test.local",
            DisplayName = displayName,
            Role = role,
            TenantId = tenantId,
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
