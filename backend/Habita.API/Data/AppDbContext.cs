using Habita.API.Infrastructure.Tenancy;
using Habita.API.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace Habita.API.Data;

public class AppDbContext : IdentityDbContext<User, IdentityRole, string>
{
    // Provider de tenant (Bloque B). Puede ser null → modo sistema (sin filtro): lo usan las
    // migraciones de design-time y cualquier construcción del contexto sin DI. En runtime la
    // DI siempre inyecta un HttpContextTenantProvider (fail-closed si no hay claim).
    private readonly ITenantProvider _tenant;

    public AppDbContext(DbContextOptions<AppDbContext> options, ITenantProvider? tenant = null)
        : base(options)
    {
        _tenant = tenant ?? new SystemTenantProvider();
    }

    public DbSet<Tenant> Tenants => Set<Tenant>();
    public DbSet<Module> Modules => Set<Module>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Organization> Organizations => Set<Organization>();
    public DbSet<Report> Reports => Set<Report>();
    public DbSet<ReportValidation> ReportValidations => Set<ReportValidation>();
    public DbSet<ReportFollow> ReportFollows => Set<ReportFollow>();
    public DbSet<ReportStatusLog> ReportStatusLogs => Set<ReportStatusLog>();
    public DbSet<Notification> Notifications => Set<Notification>();
    public DbSet<PushToken> PushTokens => Set<PushToken>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<VerificationCode> VerificationCodes => Set<VerificationCode>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);
        builder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);

        // Filtro global de tenant (Bloque B). El núcleo del aislamiento: NINGUNA query puede ver
        // datos de otro tenant, sin que el desarrollador tenga que acordarse de filtrar a mano.
        // - Modo sistema (seeder/design-time/tests de sistema): sin filtro (ve todo).
        // - Request con claim: solo su tenant.
        // - Request sin claim (token viejo / anónimo sin token): TenantId = 0 → no matchea → vacío.
        // Las entidades con columna propia se filtran por TenantId; las hijas de Report, por
        // navegación (a.Report.TenantId) para no denormalizar el TenantId.
        // NOTA: EF evalúa _tenant.IsSystem/_tenant.TenantId por-query (referencia a instancia del
        // contexto), no una sola vez al construir el modelo — por eso el switch de tenant en un
        // mismo contexto (tests) funciona.
        builder.Entity<Report>().HasQueryFilter(a => _tenant.IsSystem || a.TenantId == _tenant.TenantId);
        builder.Entity<Category>().HasQueryFilter(c => _tenant.IsSystem || c.TenantId == _tenant.TenantId);
        builder.Entity<Organization>().HasQueryFilter(o => _tenant.IsSystem || o.TenantId == _tenant.TenantId);
        builder.Entity<ReportValidation>().HasQueryFilter(v => _tenant.IsSystem || v.Report.TenantId == _tenant.TenantId);
        builder.Entity<ReportFollow>().HasQueryFilter(f => _tenant.IsSystem || f.Report.TenantId == _tenant.TenantId);
        builder.Entity<ReportStatusLog>().HasQueryFilter(l => _tenant.IsSystem || l.Report.TenantId == _tenant.TenantId);
    }

    // Estampa TenantId en toda entidad ITenantOwned nueva desde el provider actual, para que el
    // código de dominio nunca lo tenga que setear (writes automáticos, Bloque B). En modo sistema
    // no toca nada: el seeder/tests setean el TenantId a mano cuando siembran varios tenants.
    public override async Task<int> SaveChangesAsync(CancellationToken ct = default)
    {
        StampTenant();
        return await base.SaveChangesAsync(ct);
    }

    public override int SaveChanges()
    {
        StampTenant();
        return base.SaveChanges();
    }

    private void StampTenant()
    {
        if (_tenant.IsSystem)
            return;

        foreach (var entry in ChangeTracker.Entries<ITenantOwned>())
        {
            if (entry.State == EntityState.Added && entry.Entity.TenantId == 0)
                entry.Entity.TenantId = _tenant.TenantId;
        }
    }
}
