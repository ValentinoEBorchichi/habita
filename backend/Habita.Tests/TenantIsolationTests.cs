using Habita.API.DTOs.Notifications;
using Habita.API.DTOs.Reports;
using Habita.API.Infrastructure;
using Habita.API.Models;
using Habita.API.Models.Enums;
using Habita.API.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;

namespace Habita.Tests;

// Bloque B — el requisito central: cero fugas de datos entre tenants. Cada test siembra datos de
// dos tenants (en modo sistema) y confirma, entidad por entidad, que un contexto en el tenant B
// no ve NADA del tenant A: ni por lectura, ni por acción de autoridad, ni por notificaciones.
public class TenantIsolationTests
{
    private const int TenantA = 1; // Resistencia (seed)
    private const int TenantB = 2;

    private static ReportService NewService(TestDb fx)
        => new(fx.Db, new ReputationService(fx.Db), new NoopRealtimeNotifier(),
            new NoopNotificationService(), new TextSanitizer());

    // Crea el Tenant B (el A ya viene del seed) para que las FKs de TenantId resuelvan.
    private static void EnsureTenantB(TestDb fx)
    {
        fx.Tenant.UseSystem();
        if (!fx.Db.Tenants.Any(t => t.Id == TenantB))
        {
            fx.Db.Tenants.Add(new Tenant
            {
                Id = TenantB, Slug = "otro-municipio", Name = "Otro Municipio",
                IsActive = true, CreatedAt = DateTime.UtcNow,
            });
            fx.Db.SaveChanges();
        }
    }

    // ---- Reports ------------------------------------------------------------------------------

    [Fact]
    public async Task Reports_of_another_tenant_are_invisible_in_every_read_path()
    {
        using var fx = new TestDb();
        EnsureTenantB(fx);
        var citizenA = fx.AddUser("Vecino A", tenantId: TenantA);
        var citizenB = fx.AddUser("Vecino B", tenantId: TenantB);
        var reportA = fx.AddReport(citizenA.Id, tenantId: TenantA);
        // Categoría propia del tenant B (en prod, un reporte siempre usa una categoría de su tenant).
        fx.Tenant.UseSystem();
        var catB = new Category
        {
            TenantId = TenantB, ModuleId = Module.FaunaId, Name = "Fauna B", Slug = "fauna-b",
            IconKey = "paw-print", DisplayOrder = 1, IsActive = true, CreatedAt = DateTime.UtcNow,
        };
        fx.Db.Categories.Add(catB);
        fx.Db.SaveChanges();
        var reportB = fx.AddReport(citizenB.Id, tenantId: TenantB, categoryId: catB.Id);

        var sut = NewService(fx);
        fx.Tenant.UseTenant(TenantB); // "logueado" como tenant B

        // List / Paged: solo el reporte del tenant B.
        var list = await sut.ListAsync(new ReportFilters(), citizenB.Id);
        Assert.Single(list);
        Assert.Equal(reportB.Id, list[0].Id);

        var paged = await sut.ListPagedAsync(new ReportFilters(), citizenB.Id);
        Assert.Equal(1, paged.Total);
        Assert.DoesNotContain(paged.Items, r => r.Id == reportA.Id);

        // GetById del reporte del otro tenant → null (no existe para B).
        Assert.Null(await sut.GetByIdAsync(reportA.Id, citizenB.Id, callerIsAuthority: false));
        Assert.NotNull(await sut.GetByIdAsync(reportB.Id, citizenB.Id, callerIsAuthority: false));

        // Mine: el citizenA es de otro tenant; aunque su id coincidiera, su reporte no se ve.
        var mine = await sut.MineAsync(citizenA.Id);
        Assert.Empty(mine);
    }

    [Fact]
    public async Task Followed_reports_do_not_leak_across_tenants()
    {
        using var fx = new TestDb();
        EnsureTenantB(fx);
        var citizenB = fx.AddUser("Vecino B", tenantId: TenantB);
        var reportA = fx.AddReport(fx.AddUser("Vecino A", tenantId: TenantA).Id, tenantId: TenantA);

        // Un follow "cross-tenant" sembrado a mano (no debería poder verse desde B).
        fx.Tenant.UseSystem();
        fx.Db.ReportFollows.Add(new ReportFollow
        {
            Id = Guid.NewGuid(), ReportId = reportA.Id, UserId = citizenB.Id, CreatedAt = DateTime.UtcNow,
        });
        fx.Db.SaveChanges();

        var sut = NewService(fx);
        fx.Tenant.UseTenant(TenantB);

        var followed = await sut.FollowedAsync(citizenB.Id);
        Assert.Empty(followed); // el reporte seguido es de otro tenant → invisible
    }

    // ---- Categorías / Organizaciones ----------------------------------------------------------

    [Fact]
    public void Categories_and_organizations_are_scoped_to_their_tenant()
    {
        using var fx = new TestDb();
        EnsureTenantB(fx);

        // El seed dejó 23 categorías y 5 organismos en el Tenant A. Se agrega uno de cada en B.
        fx.Tenant.UseSystem();
        fx.Db.Categories.Add(new Category
        {
            TenantId = TenantB, ModuleId = Module.FaunaId, Name = "Fauna B", Slug = "fauna-b",
            IconKey = "paw-print", DisplayOrder = 1, IsActive = true, CreatedAt = DateTime.UtcNow,
        });
        fx.Db.Organizations.Add(new Organization
        {
            TenantId = TenantB, Name = "Organismo B", Type = OrganizationType.Other, IsActive = true,
        });
        fx.Db.SaveChanges();

        fx.Tenant.UseTenant(TenantB);
        Assert.All(fx.Db.Categories.ToList(), c => Assert.Equal(TenantB, c.TenantId));
        Assert.All(fx.Db.Organizations.ToList(), o => Assert.Equal(TenantB, o.TenantId));
        Assert.Single(fx.Db.Categories.ToList()); // solo "Fauna B"
        Assert.Single(fx.Db.Organizations.ToList());

        fx.Tenant.UseTenant(TenantA);
        Assert.All(fx.Db.Categories.ToList(), c => Assert.Equal(TenantA, c.TenantId));
        Assert.DoesNotContain(fx.Db.Categories.ToList(), c => c.Slug == "fauna-b");
    }

    [Fact]
    public void Same_slug_is_allowed_in_two_tenants()
    {
        using var fx = new TestDb();
        EnsureTenantB(fx);
        fx.Tenant.UseSystem();

        // El Tenant A ya tiene el slug "perro" (seed). El Tenant B puede reusarlo: el índice único
        // es (TenantId, Slug), no Slug solo.
        fx.Db.Categories.Add(new Category
        {
            TenantId = TenantB, ModuleId = Module.FaunaId, Name = "Perro", Slug = "perro",
            IconKey = "dog", DisplayOrder = 1, IsActive = true, CreatedAt = DateTime.UtcNow,
        });

        var ex = Record.Exception(() => fx.Db.SaveChanges());
        Assert.Null(ex); // no viola el índice único compuesto
    }

    // ---- Entidades hijas de Report (filtro por navegación, sin columna) ------------------------

    [Fact]
    public void Report_children_are_invisible_across_tenants()
    {
        using var fx = new TestDb();
        EnsureTenantB(fx);
        var citizenA = fx.AddUser("Vecino A", tenantId: TenantA);
        var reportA = fx.AddReport(citizenA.Id, tenantId: TenantA);

        fx.Tenant.UseSystem();
        fx.Db.ReportValidations.Add(new ReportValidation
        {
            Id = Guid.NewGuid(), ReportId = reportA.Id, UserId = citizenA.Id,
            Vote = ValidationVote.Confirm, CreatedAt = DateTime.UtcNow,
        });
        fx.Db.ReportStatusLogs.Add(new ReportStatusLog
        {
            Id = Guid.NewGuid(), ReportId = reportA.Id, AuthorityId = null,
            NewStatus = ReportStatus.Pending, InternalNote = "creada", CreatedAt = DateTime.UtcNow,
        });
        fx.Db.SaveChanges();

        // Visible en modo sistema (sin filtro)...
        Assert.NotEmpty(fx.Db.ReportValidations.ToList());
        Assert.NotEmpty(fx.Db.ReportStatusLogs.ToList());

        // ...pero un contexto del tenant B no ve ninguna hija del reporte del tenant A.
        fx.Tenant.UseTenant(TenantB);
        Assert.Empty(fx.Db.ReportValidations.ToList());
        Assert.Empty(fx.Db.ReportFollows.ToList());
        Assert.Empty(fx.Db.ReportStatusLogs.ToList());
    }

    // ---- Writes: el estampado automático usa el tenant actual ---------------------------------

    [Fact]
    public async Task Creating_a_report_stamps_the_current_tenant_automatically()
    {
        using var fx = new TestDb();
        EnsureTenantB(fx);
        // Categoría propia del tenant B para que CreateAsync la encuentre bajo su filtro.
        fx.Tenant.UseSystem();
        var catB = new Category
        {
            TenantId = TenantB, ModuleId = Module.FaunaId, Name = "Fauna B", Slug = "fauna-b",
            IconKey = "paw-print", DisplayOrder = 1, IsActive = true, CreatedAt = DateTime.UtcNow,
        };
        fx.Db.Categories.Add(catB);
        fx.Db.SaveChanges();
        var reporterB = fx.AddUser("Vecino B", tenantId: TenantB);

        var sut = NewService(fx);
        fx.Tenant.UseTenant(TenantB);

        var created = await sut.CreateAsync(
            new CreateReportRequest(catB.Id, Priority.Low, -27.4, -58.9, "Dir B", null, null, null),
            reporterB.Id, null);

        // No se seteó TenantId a mano: lo estampó SaveChanges desde el provider.
        var stored = fx.Db.Reports.IgnoreQueryFilters().Single(r => r.Id == created.Id);
        Assert.Equal(TenantB, stored.TenantId);
    }

    // ---- Autoridad acotada por tenant (B6) ----------------------------------------------------

    [Fact]
    public async Task Authority_cannot_change_status_or_cancel_another_tenants_report()
    {
        using var fx = new TestDb();
        EnsureTenantB(fx);
        var reportA = fx.AddReport(fx.AddUser("Vecino A", tenantId: TenantA).Id, tenantId: TenantA);
        var authorityBId = fx.AddUserWithRole("Autoridad B", UserRole.Authority, tenantId: TenantB).Id;

        var sut = NewService(fx);
        fx.Tenant.UseTenant(TenantB); // autoridad del tenant B

        // El reporte de A no existe para B → NotFound (no un 403): ni siquiera lo puede ver.
        await Assert.ThrowsAsync<AppException>(() => sut.ChangeStatusAsync(
            reportA.Id, new ChangeStatusRequest(ReportStatus.Verified, null), authorityBId));
        await Assert.ThrowsAsync<AppException>(() => sut.CancelAsync(
            reportA.Id, authorityBId, callerIsAuthority: true));

        // El reporte de A sigue intacto (Pending), no lo tocó la autoridad de B.
        fx.Tenant.UseSystem();
        Assert.Equal(ReportStatus.Pending, fx.Db.Reports.Single(r => r.Id == reportA.Id).Status);
    }

    [Fact]
    public async Task High_priority_notification_only_reaches_authorities_of_the_reports_tenant()
    {
        using var fx = new TestDb();
        EnsureTenantB(fx);
        var authorityA = fx.AddUserWithRole("Autoridad A", UserRole.Authority, tenantId: TenantA);
        var authorityB = fx.AddUserWithRole("Autoridad B", UserRole.Authority, tenantId: TenantB);
        var reportA = fx.AddReport(reporterId: null, tenantId: TenantA);
        reportA.Category = fx.Db.Categories.IgnoreQueryFilters().First(c => c.Id == reportA.CategoryId);

        var sut = new NotificationService(
            fx.Db, new NoopPush(), NullLogger<NotificationService>.Instance);

        // El notifier corre en el flujo del reporte (tenant A). Se prueba que aun así solo alcanza
        // a las autoridades del tenant del reporte, no a las de otros municipios.
        fx.Tenant.UseTenant(TenantA);
        await sut.NotifyAuthoritiesOfHighPriorityReportAsync(reportA);

        fx.Tenant.UseSystem();
        var notified = fx.Db.Notifications.Select(n => n.UserId).ToList();
        Assert.Contains(authorityA.Id, notified);
        Assert.DoesNotContain(authorityB.Id, notified); // autoridad de otro tenant: no recibe
    }

    // ---- Fail-closed ---------------------------------------------------------------------------

    [Fact]
    public async Task A_request_without_a_valid_tenant_sees_nothing_fail_closed()
    {
        using var fx = new TestDb();
        var citizenA = fx.AddUser("Vecino A", tenantId: TenantA);
        fx.AddReport(citizenA.Id, tenantId: TenantA);

        var sut = NewService(fx);
        fx.Tenant.UseTenant(0); // tenant inexistente = token sin claim / previo al Bloque B

        Assert.Empty(await sut.ListAsync(new ReportFilters(), citizenA.Id));
        Assert.Empty(fx.Db.Categories.ToList());
        Assert.Empty(fx.Db.Organizations.ToList());
    }

    // ---- Fakes ---------------------------------------------------------------------------------

    private sealed class NoopRealtimeNotifier : IReportRealtimeNotifier
    {
        public Task NewReportNearbyAsync(Report report, ReportListItemDto listItem, CancellationToken ct = default) => Task.CompletedTask;
        public Task ConfirmationsUpdatedAsync(Report report, CancellationToken ct = default) => Task.CompletedTask;
        public Task StatusChangedAsync(Report report, CancellationToken ct = default) => Task.CompletedTask;
    }

    private sealed class NoopNotificationService : INotificationService
    {
        public Task NotifyAuthoritiesOfHighPriorityReportAsync(Report report, CancellationToken ct = default) => Task.CompletedTask;
        public Task NotifyStatusChangedAsync(Report report, CancellationToken ct = default) => Task.CompletedTask;
        public Task<IReadOnlyList<NotificationDto>> ListAsync(string userId, CancellationToken ct = default)
            => Task.FromResult<IReadOnlyList<NotificationDto>>([]);
        public Task MarkReadAsync(Guid id, string userId, CancellationToken ct = default) => Task.CompletedTask;
    }

    private sealed class NoopPush : IPushMessagingClient
    {
        public Task<IReadOnlyList<PushSendResult>> SendAsync(
            IReadOnlyList<PushMessage> messages, CancellationToken ct = default)
            => Task.FromResult<IReadOnlyList<PushSendResult>>(
                messages.Select(m => new PushSendResult(m.Token, true, false)).ToList());
    }
}
