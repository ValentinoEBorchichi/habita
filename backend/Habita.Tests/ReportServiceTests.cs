using Habita.API.DTOs.Reports;
using Habita.API.DTOs.Notifications;
using Habita.API.Infrastructure;
using Habita.API.Models;
using Habita.API.Models.Enums;
using Habita.API.Services;
using Microsoft.EntityFrameworkCore;

namespace Habita.Tests;

public class ReportServiceTests
{
    private static ReportService NewService(
        TestDb fx, IReportRealtimeNotifier? notifier = null, INotificationService? notifications = null)
        => new(fx.Db, new ReputationService(fx.Db), notifier ?? new RecordingRealtimeNotifier(),
            notifications ?? new RecordingNotificationService(), new TextSanitizer());

    // Registra los emits de SignalR para que los tests verifiquen el contrato de tiempo real.
    private sealed class RecordingRealtimeNotifier : IReportRealtimeNotifier
    {
        public int NewReportNearby { get; private set; }
        public int ConfirmationsUpdated { get; private set; }
        public int StatusChanged { get; private set; }
        public ReportListItemDto? LastNewReport { get; private set; }

        public Task NewReportNearbyAsync(Report report, ReportListItemDto listItem, CancellationToken ct = default)
        {
            NewReportNearby++;
            LastNewReport = listItem;
            return Task.CompletedTask;
        }

        public Task ConfirmationsUpdatedAsync(Report report, CancellationToken ct = default)
        {
            ConfirmationsUpdated++;
            return Task.CompletedTask;
        }

        public Task StatusChangedAsync(Report report, CancellationToken ct = default)
        {
            StatusChanged++;
            return Task.CompletedTask;
        }
    }

    // Registra las llamadas de push/in-app para que los tests verifiquen el enganche sin tocar Firebase.
    private sealed class RecordingNotificationService : INotificationService
    {
        public int AuthoritiesNotified { get; private set; }
        public int StatusChangedNotified { get; private set; }

        public Task NotifyAuthoritiesOfHighPriorityReportAsync(Report report, CancellationToken ct = default)
        {
            AuthoritiesNotified++;
            return Task.CompletedTask;
        }

        public Task NotifyStatusChangedAsync(Report report, CancellationToken ct = default)
        {
            StatusChangedNotified++;
            return Task.CompletedTask;
        }

        public Task<IReadOnlyList<NotificationDto>> ListAsync(string userId, CancellationToken ct = default)
            => Task.FromResult<IReadOnlyList<NotificationDto>>([]);

        public Task MarkReadAsync(Guid id, string userId, CancellationToken ct = default)
            => Task.CompletedTask;
    }

    private static CreateReportRequest NewReportRequest(TestDb fx, Priority priority)
    {
        var categoryId = fx.Db.Categories.Where(c => c.IsActive).Select(c => c.Id).First();
        return new CreateReportRequest(categoryId, priority, -27.45, -58.98, "Test 123, Resistencia", null, null, null);
    }

    [Fact]
    public async Task Creating_a_high_priority_report_emits_NewReportNearby()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var notifier = new RecordingRealtimeNotifier();
        var sut = NewService(fx, notifier);

        await sut.CreateAsync(NewReportRequest(fx, Priority.High), reporter.Id, null);

        Assert.Equal(1, notifier.NewReportNearby);
        Assert.NotNull(notifier.LastNewReport);
        Assert.False(notifier.LastNewReport!.IsMine); // broadcast payload is per-user-neutral
    }

    [Fact]
    public async Task Creating_a_high_priority_report_notifies_authorities()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var notifications = new RecordingNotificationService();
        var sut = NewService(fx, notifications: notifications);

        await sut.CreateAsync(NewReportRequest(fx, Priority.High), reporter.Id, null);

        Assert.Equal(1, notifications.AuthoritiesNotified);
    }

    [Fact]
    public async Task Creating_a_medium_priority_report_does_not_emit_NewReportNearby()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var notifier = new RecordingRealtimeNotifier();
        var sut = NewService(fx, notifier);

        await sut.CreateAsync(NewReportRequest(fx, Priority.Medium), reporter.Id, null);

        Assert.Equal(0, notifier.NewReportNearby); // only urgent (High) is pushed live (§12)
    }

    [Fact]
    public async Task Changing_status_emits_ReportStatusChanged_the_key_use_case()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var authority = fx.AddUser("Authority");
        var report = fx.AddReport(reporter.Id);
        var notifier = new RecordingRealtimeNotifier();
        var sut = NewService(fx, notifier);

        await sut.ChangeStatusAsync(
            report.Id, new ChangeStatusRequest(ReportStatus.InProgress, "En camino"), authority.Id);

        Assert.Equal(1, notifier.StatusChanged);
    }

    [Fact]
    public async Task Changing_status_notifies_the_reporter()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var authority = fx.AddUser("Authority");
        var report = fx.AddReport(reporter.Id);
        var notifications = new RecordingNotificationService();
        var sut = NewService(fx, notifications: notifications);

        await sut.ChangeStatusAsync(
            report.Id, new ChangeStatusRequest(ReportStatus.InProgress, "En camino"), authority.Id);

        Assert.Equal(1, notifications.StatusChangedNotified);
    }

    [Fact]
    public async Task Validating_to_the_verify_threshold_emits_confirmations_and_a_status_change()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var report = fx.AddReport(reporter.Id);
        var notifier = new RecordingRealtimeNotifier();
        var sut = NewService(fx, notifier);

        // 3 confirmaciones → auto-Verificada: cada una emite ConfirmationsUpdated y la última también StatusChanged.
        for (var i = 0; i < 3; i++)
        {
            var citizen = fx.AddUser($"Citizen{i}");
            await sut.ValidateAsync(report.Id, new ValidateReportRequest(ValidationVote.Confirm), citizen.Id);
        }

        Assert.Equal(3, notifier.ConfirmationsUpdated);
        Assert.Equal(1, notifier.StatusChanged);
        Assert.Equal(ReportStatus.Verified, fx.StatusOf(report.Id));
    }

    [Fact]
    public async Task Validating_to_the_verify_threshold_notifies_the_reporter_once()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var report = fx.AddReport(reporter.Id);
        var notifications = new RecordingNotificationService();
        var sut = NewService(fx, notifications: notifications);

        for (var i = 0; i < 3; i++)
        {
            var citizen = fx.AddUser($"Citizen{i}");
            await sut.ValidateAsync(report.Id, new ValidateReportRequest(ValidationVote.Confirm), citizen.Id);
        }

        // Solo la 3.ra validación cruza el umbral (auto-transición a Verified); las dos
        // primeras solo actualizan confirmaciones, sin notificar cambio de estado.
        Assert.Equal(1, notifications.StatusChangedNotified);
    }

    [Fact]
    public async Task Validating_twice_returns_409_conflict()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var citizen = fx.AddUser("Citizen");
        var report = fx.AddReport(reporter.Id);
        var sut = NewService(fx);

        await sut.ValidateAsync(report.Id, new ValidateReportRequest(ValidationVote.Confirm), citizen.Id);

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            sut.ValidateAsync(report.Id, new ValidateReportRequest(ValidationVote.Confirm), citizen.Id));
        Assert.Equal(409, ex.StatusCode);
    }

    [Fact]
    public async Task Unique_index_blocks_duplicate_validation_at_the_database()
    {
        using var fx = new TestDb();
        var citizen = fx.AddUser("Citizen");
        var report = fx.AddReport(reporterId: null);

        fx.Db.ReportValidations.Add(new ReportValidation
        {
            Id = Guid.NewGuid(), ReportId = report.Id, UserId = citizen.Id,
            Vote = ValidationVote.Confirm, CreatedAt = DateTime.UtcNow,
        });
        fx.Db.ReportValidations.Add(new ReportValidation
        {
            Id = Guid.NewGuid(), ReportId = report.Id, UserId = citizen.Id,
            Vote = ValidationVote.Reject, CreatedAt = DateTime.UtcNow,
        });

        await Assert.ThrowsAsync<DbUpdateException>(() => fx.Db.SaveChangesAsync());
    }

    [Fact]
    public async Task Three_confirmations_verify_the_report_and_award_the_reporter()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter", reputation: 0);
        var report = fx.AddReport(reporter.Id);
        var sut = NewService(fx);

        foreach (var name in new[] { "C1", "C2", "C3" })
        {
            var c = fx.AddUser(name);
            await sut.ValidateAsync(report.Id, new ValidateReportRequest(ValidationVote.Confirm), c.Id);
        }

        Assert.Equal(ReportStatus.Verified, fx.StatusOf(report.Id));
        Assert.Equal(ReputationService.ReportVerified, fx.ReputationOf(reporter.Id)); // +10
    }

    [Fact]
    public async Task Two_confirmations_stay_pending()
    {
        using var fx = new TestDb();
        var report = fx.AddReport(fx.AddUser("Reporter").Id);
        var sut = NewService(fx);

        for (var i = 0; i < 2; i++)
            await sut.ValidateAsync(report.Id, new ValidateReportRequest(ValidationVote.Confirm), fx.AddUser($"C{i}").Id);

        Assert.Equal(ReportStatus.Pending, fx.StatusOf(report.Id));
    }

    [Fact]
    public async Task Two_rejects_with_no_confirmations_mark_false_and_penalize_reporter()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter", reputation: 50);
        var report = fx.AddReport(reporter.Id);
        var sut = NewService(fx);

        foreach (var name in new[] { "R1", "R2" })
            await sut.ValidateAsync(report.Id, new ValidateReportRequest(ValidationVote.Reject), fx.AddUser(name).Id);

        Assert.Equal(ReportStatus.False, fx.StatusOf(report.Id));
        Assert.Equal(50 + ReputationService.ReportFalseByCommunity, fx.ReputationOf(reporter.Id)); // 50 − 3
    }

    [Fact]
    public async Task Validator_earns_five_points()
    {
        using var fx = new TestDb();
        var citizen = fx.AddUser("Citizen", reputation: 0);
        var report = fx.AddReport(fx.AddUser("Reporter").Id);
        var sut = NewService(fx);

        await sut.ValidateAsync(report.Id, new ValidateReportRequest(ValidationVote.Confirm), citizen.Id);

        Assert.Equal(ReputationService.ValidationCast, fx.ReputationOf(citizen.Id)); // +5
    }

    [Fact]
    public async Task Authority_resolving_awards_fifteen_and_writes_a_status_log()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter", reputation: 0);
        var authority = fx.AddUser("Authority");
        var report = fx.AddReport(reporter.Id, ReportStatus.InProgress);
        var sut = NewService(fx);

        await sut.ChangeStatusAsync(
            report.Id, new ChangeStatusRequest(ReportStatus.Resolved, "Reubicado por Zoonosis"), authority.Id);

        Assert.Equal(ReportStatus.Resolved, fx.StatusOf(report.Id));
        Assert.Equal(ReputationService.AlertResolved, fx.ReputationOf(reporter.Id)); // +15
        Assert.True(await fx.Db.ReportStatusLogs.AnyAsync(l => l.ReportId == report.Id && l.AuthorityId == authority.Id));
    }

    [Fact]
    public async Task Authority_marking_false_penalizes_five()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter", reputation: 50);
        var authority = fx.AddUser("Authority");
        var report = fx.AddReport(reporter.Id);
        var sut = NewService(fx);

        await sut.ChangeStatusAsync(
            report.Id, new ChangeStatusRequest(ReportStatus.False, "Era una bolsa, no un animal"), authority.Id);

        Assert.Equal(50 + ReputationService.ReportFalseByAuthority, fx.ReputationOf(reporter.Id)); // 50 − 5
    }

    [Fact]
    public async Task Cannot_change_status_of_a_closed_report()
    {
        using var fx = new TestDb();
        var authority = fx.AddUser("Authority");
        var report = fx.AddReport(fx.AddUser("Reporter").Id, ReportStatus.Resolved);
        var sut = NewService(fx);

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            sut.ChangeStatusAsync(report.Id, new ChangeStatusRequest(ReportStatus.InProgress, null), authority.Id));
        Assert.Equal(409, ex.StatusCode);
    }

    [Fact]
    public async Task Followed_returns_the_report_with_its_category_loaded()
    {
        // Regresión: FollowedAsync antes hacía Include(Category) después de Select(f => f.Report),
        // que EF Core ignora → Category null → NRE en el mapper → 500 en la pestaña "Seguidas".
        using var fx = new TestDb();
        var citizen = fx.AddUser("Citizen");
        var report = fx.AddReport(fx.AddUser("Reporter").Id);
        var sut = NewService(fx);

        await sut.FollowAsync(report.Id, citizen.Id);

        var followed = await sut.FollowedAsync(citizen.Id);

        var item = Assert.Single(followed);
        Assert.Equal(report.Id, item.Id);
        Assert.True(item.IsFollowing);
        Assert.False(string.IsNullOrEmpty(item.CategoryName));
    }

    [Fact]
    public async Task Owner_citizen_can_cancel_an_untouched_pending_report()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var report = fx.AddReport(reporter.Id);
        var sut = NewService(fx);

        await sut.CancelAsync(report.Id, reporter.Id, callerIsAuthority: false);

        Assert.Equal(ReportStatus.Cancelled, fx.StatusOf(report.Id));
        // Cancelada → invisible en todos lados.
        Assert.Null(await sut.GetByIdAsync(report.Id, reporter.Id, callerIsAuthority: false));
        Assert.Empty(await sut.MineAsync(reporter.Id));
    }

    [Fact]
    public async Task Guest_can_cancel_their_own_report_by_token_subject()
    {
        using var fx = new TestDb();
        const string guestId = "guest-abc-123";
        var report = fx.AddReport(reporterId: null, anonymousReporterId: guestId);
        var sut = NewService(fx);

        await sut.CancelAsync(report.Id, guestId, callerIsAuthority: false);

        Assert.Equal(ReportStatus.Cancelled, fx.StatusOf(report.Id));
    }

    [Fact]
    public async Task Authority_can_cancel_any_untouched_pending_report()
    {
        using var fx = new TestDb();
        var report = fx.AddReport(fx.AddUser("Reporter").Id);
        var sut = NewService(fx);

        await sut.CancelAsync(report.Id, fx.AddUser("Authority").Id, callerIsAuthority: true);

        Assert.Equal(ReportStatus.Cancelled, fx.StatusOf(report.Id));
    }

    [Fact]
    public async Task A_stranger_cannot_cancel_someone_elses_report()
    {
        using var fx = new TestDb();
        var report = fx.AddReport(fx.AddUser("Reporter").Id);
        var sut = NewService(fx);

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            sut.CancelAsync(report.Id, fx.AddUser("Stranger").Id, callerIsAuthority: false));
        Assert.Equal(403, ex.StatusCode);
        Assert.Equal(ReportStatus.Pending, fx.StatusOf(report.Id));
    }

    [Fact]
    public async Task Cannot_cancel_once_the_report_has_a_validation()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var report = fx.AddReport(reporter.Id);
        var sut = NewService(fx);
        await sut.ValidateAsync(report.Id, new ValidateReportRequest(ValidationVote.Confirm), fx.AddUser("C1").Id);

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            sut.CancelAsync(report.Id, reporter.Id, callerIsAuthority: false));
        Assert.Equal(409, ex.StatusCode);
    }

    [Fact]
    public async Task Cancelling_an_already_cancelled_report_returns_404()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var report = fx.AddReport(reporter.Id);
        var sut = NewService(fx);
        await sut.CancelAsync(report.Id, reporter.Id, callerIsAuthority: false);

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            sut.CancelAsync(report.Id, reporter.Id, callerIsAuthority: false));
        Assert.Equal(404, ex.StatusCode);
    }

    [Fact]
    public async Task Guest_reported_report_auto_verifies_without_crashing()
    {
        using var fx = new TestDb();
        var report = fx.AddReport(reporterId: null); // guest reporter
        var sut = NewService(fx);

        foreach (var name in new[] { "C1", "C2", "C3" })
            await sut.ValidateAsync(report.Id, new ValidateReportRequest(ValidationVote.Confirm), fx.AddUser(name).Id);

        Assert.Equal(ReportStatus.Verified, fx.StatusOf(report.Id));
    }

    [Fact]
    public async Task Reporter_cannot_validate_their_own_report_returns_403()
    {
        // Integridad de reputación: un reportante registrado no puede confirmar/rechazar su propio
        // reporte. No se registra voto, el estado sigue Pending y no se otorgan puntos.
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter", reputation: 0);
        var report = fx.AddReport(reporter.Id);
        var sut = NewService(fx);

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            sut.ValidateAsync(report.Id, new ValidateReportRequest(ValidationVote.Confirm), reporter.Id));

        Assert.Equal(403, ex.StatusCode);
        Assert.False(await fx.Db.ReportValidations.AnyAsync(v => v.ReportId == report.Id));
        Assert.Equal(ReportStatus.Pending, fx.StatusOf(report.Id));
        Assert.Equal(0, fx.ReputationOf(reporter.Id));
    }

    [Fact]
    public async Task Guest_reporter_cannot_validate_their_own_anonymous_report_returns_403()
    {
        // Caso invitado: el creador invitado, identificado por el sujeto del token, tampoco puede validar.
        using var fx = new TestDb();
        const string guestId = "guest-xyz-789";
        var report = fx.AddReport(reporterId: null, anonymousReporterId: guestId);
        var sut = NewService(fx);

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            sut.ValidateAsync(report.Id, new ValidateReportRequest(ValidationVote.Confirm), guestId));

        Assert.Equal(403, ex.StatusCode);
        Assert.False(await fx.Db.ReportValidations.AnyAsync(v => v.ReportId == report.Id));
    }

    [Fact]
    public async Task Reporter_can_still_delete_after_a_blocked_self_validation()
    {
        // Con la autovalidación bloqueada, el reportante no puede agregar actividad a su propia
        // alerta, así que una alerta Pending sin actividad sigue siendo eliminable.
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var report = fx.AddReport(reporter.Id);
        var sut = NewService(fx);

        await Assert.ThrowsAsync<AppException>(() =>
            sut.ValidateAsync(report.Id, new ValidateReportRequest(ValidationVote.Confirm), reporter.Id));

        await sut.CancelAsync(report.Id, reporter.Id, callerIsAuthority: false);
        Assert.Equal(ReportStatus.Cancelled, fx.StatusOf(report.Id));
    }

    [Fact]
    public async Task Reporter_can_create_multiple_reports_in_the_same_session()
    {
        // No hay regla de unicidad por reportante: un usuario puede reportar muchas veces.
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var categoryId = fx.Db.Categories.Where(c => c.IsActive).Select(c => c.Id).First();
        var sut = NewService(fx);

        CreateReportRequest Req() =>
            new(categoryId, Priority.Medium, -27.45, -58.98, "Calle 1, Resistencia", null, null, null);

        var first = await sut.CreateAsync(Req(), reporter.Id, anonymousReporterId: null);
        var second = await sut.CreateAsync(Req(), reporter.Id, anonymousReporterId: null);

        Assert.NotEqual(first.Id, second.Id);
        Assert.Equal(2, (await sut.MineAsync(reporter.Id)).Count);
    }

    // Sanitización (XSS almacenado)

    [Fact]
    public async Task Creating_an_report_strips_html_from_description_and_address()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var categoryId = fx.Db.Categories.Where(c => c.IsActive).Select(c => c.Id).First();
        var sut = NewService(fx);

        var request = new CreateReportRequest(
            categoryId, Priority.Medium, -27.45, -58.98,
            Address: "Av. 9 de Julio 1200 <script>report(1)</script>",
            Description: "<script>report('xss')</script>Serpiente grande",
            PhotoUrl: null, OrganizationId: null);

        var created = await sut.CreateAsync(request, reporter.Id, anonymousReporterId: null);

        // No queda nada peligroso: sin tags, y el texto plano sobrevive.
        var stored = await fx.Db.Reports.AsNoTracking().SingleAsync(a => a.Id == created.Id);
        Assert.DoesNotContain("<script", stored.Description);
        Assert.DoesNotContain("<", stored.Description);
        Assert.Contains("Serpiente grande", stored.Description);
        Assert.DoesNotContain("<", stored.Address);
        Assert.Contains("Av. 9 de Julio", stored.Address);
    }

    [Fact]
    public async Task Changing_status_strips_html_from_the_internal_note()
    {
        using var fx = new TestDb();
        var authority = fx.AddUser("Authority");
        var report = fx.AddReport(fx.AddUser("Reporter").Id, ReportStatus.InProgress);
        var sut = NewService(fx);

        await sut.ChangeStatusAsync(
            report.Id,
            new ChangeStatusRequest(ReportStatus.Resolved, "<img src=x onerror=report(1)>Reubicado"),
            authority.Id);

        var log = await fx.Db.ReportStatusLogs.AsNoTracking().SingleAsync(l => l.ReportId == report.Id);
        Assert.DoesNotContain("<", log.InternalNote);
        Assert.DoesNotContain("onerror", log.InternalNote);
        Assert.Contains("Reubicado", log.InternalNote);
    }

    // Listado paginado

    [Fact]
    public async Task Paged_listing_returns_the_requested_slice_and_total()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        SeedReports(fx, reporter.Id, count: 25);
        var sut = NewService(fx);

        var page1 = await sut.ListPagedAsync(
            new ReportFilters { Page = 1, PageSize = 10 }, reporter.Id);
        var page3 = await sut.ListPagedAsync(
            new ReportFilters { Page = 3, PageSize = 10 }, reporter.Id);

        Assert.Equal(25, page1.Total);
        Assert.Equal(3, page1.TotalPages);
        Assert.Equal(10, page1.Items.Count);
        Assert.Equal(5, page3.Items.Count); // last page: 25 − 20

        // Las páginas no se superponen.
        Assert.Empty(page1.Items.Select(i => i.Id).Intersect(page3.Items.Select(i => i.Id)));
    }

    [Fact]
    public async Task Paged_listing_orders_newest_first()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        SeedReports(fx, reporter.Id, count: 5);
        var sut = NewService(fx);

        var page = await sut.ListPagedAsync(new ReportFilters { Page = 1, PageSize = 5 }, reporter.Id);

        var createdAt = page.Items.Select(i => i.CreatedAt).ToList();
        Assert.Equal(createdAt.OrderByDescending(d => d).ToList(), createdAt);
    }

    [Fact]
    public async Task Paged_listing_clamps_page_size_and_defaults_when_unset()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        SeedReports(fx, reporter.Id, count: 3);
        var sut = NewService(fx);

        var clamped = await sut.ListPagedAsync(
            new ReportFilters { Page = 1, PageSize = 9999 }, reporter.Id);
        Assert.Equal(100, clamped.PageSize); // clamped to MaxPageSize

        var defaulted = await sut.ListPagedAsync(new ReportFilters(), reporter.Id);
        Assert.Equal(1, defaulted.Page);
        Assert.Equal(20, defaulted.PageSize); // DefaultPageSize
    }

    [Fact]
    public async Task Paged_listing_filters_by_status_in_the_database()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        SeedReports(fx, reporter.Id, count: 6, status: ReportStatus.Pending);
        SeedReports(fx, reporter.Id, count: 4, status: ReportStatus.Resolved);
        var sut = NewService(fx);

        var resolved = await sut.ListPagedAsync(
            new ReportFilters { Page = 1, PageSize = 50, Status = ReportStatus.Resolved }, reporter.Id);

        Assert.Equal(4, resolved.Total);
        Assert.All(resolved.Items, i => Assert.Equal(nameof(ReportStatus.Resolved), i.Status));
    }

    // Inserta `count` alertas con CreatedAt estrictamente decreciente.
    private static void SeedReports(
        TestDb fx, string reporterId, int count, ReportStatus status = ReportStatus.Pending)
    {
        var categoryId = fx.Db.Categories.Where(c => c.IsActive).Select(c => c.Id).First();
        var now = DateTime.UtcNow;
        for (var i = 0; i < count; i++)
        {
            fx.Db.Reports.Add(new Report
            {
                Id = Guid.NewGuid(),
                ReporterId = reporterId,
                CategoryId = categoryId,
                Priority = Priority.Medium,
                Status = status,
                Latitude = -27.45,
                Longitude = -58.98,
                Address = $"Calle {i}, Resistencia",
                CreatedAt = now.AddMinutes(-i),
                UpdatedAt = now.AddMinutes(-i),
            });
        }
        fx.Db.SaveChanges();
    }

    // Transacción cabecera-detalle / rollback

    // Fuerza una falla justo después del insert de la cabecera para demostrar el rollback.
    private sealed class FailingReportService : ReportService
    {
        public FailingReportService(TestDb fx, IReportRealtimeNotifier notifier)
            : base(fx.Db, new ReputationService(fx.Db), notifier, new RecordingNotificationService(), new TextSanitizer()) { }

        protected override Task AddInitialStatusLogAsync(Report report, CancellationToken ct)
            => throw new InvalidOperationException("Simulated mid-transaction failure.");
    }

    [Fact]
    public async Task Creating_an_report_writes_its_initial_status_log_atomically()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var categoryId = fx.Db.Categories.Where(c => c.IsActive).Select(c => c.Id).First();
        var sut = NewService(fx);

        var created = await sut.CreateAsync(
            new CreateReportRequest(categoryId, Priority.Medium, -27.45, -58.98, "Calle 1", null, null, null),
            reporter.Id, anonymousReporterId: null);

        var log = Assert.Single(await fx.Db.ReportStatusLogs.Where(l => l.ReportId == created.Id).ToListAsync());
        Assert.Equal(ReportStatus.Pending, log.NewStatus);
        Assert.Null(log.AuthorityId); // creation is a system event, not an authority action
    }

    [Fact]
    public async Task Report_creation_rolls_back_both_rows_when_the_initial_log_fails()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var categoryId = fx.Db.Categories.Where(c => c.IsActive).Select(c => c.Id).First();
        var sut = new FailingReportService(fx, new RecordingRealtimeNotifier());

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            sut.CreateAsync(
                new CreateReportRequest(categoryId, Priority.Medium, -27.45, -58.98, "Calle 1", null, null, null),
                reporter.Id, anonymousReporterId: null));

        // Ni la cabecera ni el detalle deben sobrevivir a una falla parcial.
        Assert.Equal(0, await fx.Db.Reports.CountAsync());
        Assert.Equal(0, await fx.Db.ReportStatusLogs.CountAsync());
    }
}
