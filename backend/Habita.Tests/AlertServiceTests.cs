using Habita.API.DTOs.Alerts;
using Habita.API.DTOs.Notifications;
using Habita.API.Infrastructure;
using Habita.API.Models;
using Habita.API.Models.Enums;
using Habita.API.Services;
using Microsoft.EntityFrameworkCore;

namespace Habita.Tests;

public class AlertServiceTests
{
    private static AlertService NewService(
        TestDb fx, IAlertRealtimeNotifier? notifier = null, INotificationService? notifications = null)
        => new(fx.Db, new ReputationService(fx.Db), notifier ?? new RecordingRealtimeNotifier(),
            notifications ?? new RecordingNotificationService(), new TextSanitizer());

    // Registra los emits de SignalR para que los tests verifiquen el contrato de tiempo real.
    private sealed class RecordingRealtimeNotifier : IAlertRealtimeNotifier
    {
        public int NewAlertNearby { get; private set; }
        public int ConfirmationsUpdated { get; private set; }
        public int StatusChanged { get; private set; }
        public AlertListItemDto? LastNewAlert { get; private set; }

        public Task NewAlertNearbyAsync(Alert alert, AlertListItemDto listItem, CancellationToken ct = default)
        {
            NewAlertNearby++;
            LastNewAlert = listItem;
            return Task.CompletedTask;
        }

        public Task ConfirmationsUpdatedAsync(Alert alert, CancellationToken ct = default)
        {
            ConfirmationsUpdated++;
            return Task.CompletedTask;
        }

        public Task StatusChangedAsync(Alert alert, CancellationToken ct = default)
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

        public Task NotifyAuthoritiesOfHighPriorityAlertAsync(Alert alert, CancellationToken ct = default)
        {
            AuthoritiesNotified++;
            return Task.CompletedTask;
        }

        public Task NotifyStatusChangedAsync(Alert alert, CancellationToken ct = default)
        {
            StatusChangedNotified++;
            return Task.CompletedTask;
        }

        public Task<IReadOnlyList<NotificationDto>> ListAsync(string userId, CancellationToken ct = default)
            => Task.FromResult<IReadOnlyList<NotificationDto>>([]);

        public Task MarkReadAsync(Guid id, string userId, CancellationToken ct = default)
            => Task.CompletedTask;
    }

    private static CreateAlertRequest NewAlertRequest(TestDb fx, Priority priority)
    {
        var categoryId = fx.Db.FaunaCategories.Where(c => c.IsActive).Select(c => c.Id).First();
        return new CreateAlertRequest(categoryId, priority, -27.45, -58.98, "Test 123, Resistencia", null, null, null);
    }

    [Fact]
    public async Task Creating_a_high_priority_alert_emits_NewAlertNearby()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var notifier = new RecordingRealtimeNotifier();
        var sut = NewService(fx, notifier);

        await sut.CreateAsync(NewAlertRequest(fx, Priority.High), reporter.Id, null);

        Assert.Equal(1, notifier.NewAlertNearby);
        Assert.NotNull(notifier.LastNewAlert);
        Assert.False(notifier.LastNewAlert!.IsMine); // broadcast payload is per-user-neutral
    }

    [Fact]
    public async Task Creating_a_high_priority_alert_notifies_authorities()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var notifications = new RecordingNotificationService();
        var sut = NewService(fx, notifications: notifications);

        await sut.CreateAsync(NewAlertRequest(fx, Priority.High), reporter.Id, null);

        Assert.Equal(1, notifications.AuthoritiesNotified);
    }

    [Fact]
    public async Task Creating_a_medium_priority_alert_does_not_emit_NewAlertNearby()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var notifier = new RecordingRealtimeNotifier();
        var sut = NewService(fx, notifier);

        await sut.CreateAsync(NewAlertRequest(fx, Priority.Medium), reporter.Id, null);

        Assert.Equal(0, notifier.NewAlertNearby); // only urgent (High) is pushed live (§12)
    }

    [Fact]
    public async Task Changing_status_emits_AlertStatusChanged_the_key_use_case()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var authority = fx.AddUser("Authority");
        var alert = fx.AddAlert(reporter.Id);
        var notifier = new RecordingRealtimeNotifier();
        var sut = NewService(fx, notifier);

        await sut.ChangeStatusAsync(
            alert.Id, new ChangeStatusRequest(AlertStatus.InProgress, "En camino"), authority.Id);

        Assert.Equal(1, notifier.StatusChanged);
    }

    [Fact]
    public async Task Changing_status_notifies_the_reporter()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var authority = fx.AddUser("Authority");
        var alert = fx.AddAlert(reporter.Id);
        var notifications = new RecordingNotificationService();
        var sut = NewService(fx, notifications: notifications);

        await sut.ChangeStatusAsync(
            alert.Id, new ChangeStatusRequest(AlertStatus.InProgress, "En camino"), authority.Id);

        Assert.Equal(1, notifications.StatusChangedNotified);
    }

    [Fact]
    public async Task Validating_to_the_verify_threshold_emits_confirmations_and_a_status_change()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var alert = fx.AddAlert(reporter.Id);
        var notifier = new RecordingRealtimeNotifier();
        var sut = NewService(fx, notifier);

        // 3 confirmaciones → auto-Verificada: cada una emite ConfirmationsUpdated y la última también StatusChanged.
        for (var i = 0; i < 3; i++)
        {
            var citizen = fx.AddUser($"Citizen{i}");
            await sut.ValidateAsync(alert.Id, new ValidateAlertRequest(ValidationVote.Confirm), citizen.Id);
        }

        Assert.Equal(3, notifier.ConfirmationsUpdated);
        Assert.Equal(1, notifier.StatusChanged);
        Assert.Equal(AlertStatus.Verified, fx.StatusOf(alert.Id));
    }

    [Fact]
    public async Task Validating_to_the_verify_threshold_notifies_the_reporter_once()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var alert = fx.AddAlert(reporter.Id);
        var notifications = new RecordingNotificationService();
        var sut = NewService(fx, notifications: notifications);

        for (var i = 0; i < 3; i++)
        {
            var citizen = fx.AddUser($"Citizen{i}");
            await sut.ValidateAsync(alert.Id, new ValidateAlertRequest(ValidationVote.Confirm), citizen.Id);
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
        var alert = fx.AddAlert(reporter.Id);
        var sut = NewService(fx);

        await sut.ValidateAsync(alert.Id, new ValidateAlertRequest(ValidationVote.Confirm), citizen.Id);

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            sut.ValidateAsync(alert.Id, new ValidateAlertRequest(ValidationVote.Confirm), citizen.Id));
        Assert.Equal(409, ex.StatusCode);
    }

    [Fact]
    public async Task Unique_index_blocks_duplicate_validation_at_the_database()
    {
        using var fx = new TestDb();
        var citizen = fx.AddUser("Citizen");
        var alert = fx.AddAlert(reporterId: null);

        fx.Db.AlertValidations.Add(new AlertValidation
        {
            Id = Guid.NewGuid(), AlertId = alert.Id, UserId = citizen.Id,
            Vote = ValidationVote.Confirm, CreatedAt = DateTime.UtcNow,
        });
        fx.Db.AlertValidations.Add(new AlertValidation
        {
            Id = Guid.NewGuid(), AlertId = alert.Id, UserId = citizen.Id,
            Vote = ValidationVote.Reject, CreatedAt = DateTime.UtcNow,
        });

        await Assert.ThrowsAsync<DbUpdateException>(() => fx.Db.SaveChangesAsync());
    }

    [Fact]
    public async Task Three_confirmations_verify_the_alert_and_award_the_reporter()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter", reputation: 0);
        var alert = fx.AddAlert(reporter.Id);
        var sut = NewService(fx);

        foreach (var name in new[] { "C1", "C2", "C3" })
        {
            var c = fx.AddUser(name);
            await sut.ValidateAsync(alert.Id, new ValidateAlertRequest(ValidationVote.Confirm), c.Id);
        }

        Assert.Equal(AlertStatus.Verified, fx.StatusOf(alert.Id));
        Assert.Equal(ReputationService.AlertVerified, fx.ReputationOf(reporter.Id)); // +10
    }

    [Fact]
    public async Task Two_confirmations_stay_pending()
    {
        using var fx = new TestDb();
        var alert = fx.AddAlert(fx.AddUser("Reporter").Id);
        var sut = NewService(fx);

        for (var i = 0; i < 2; i++)
            await sut.ValidateAsync(alert.Id, new ValidateAlertRequest(ValidationVote.Confirm), fx.AddUser($"C{i}").Id);

        Assert.Equal(AlertStatus.Pending, fx.StatusOf(alert.Id));
    }

    [Fact]
    public async Task Two_rejects_with_no_confirmations_mark_false_and_penalize_reporter()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter", reputation: 50);
        var alert = fx.AddAlert(reporter.Id);
        var sut = NewService(fx);

        foreach (var name in new[] { "R1", "R2" })
            await sut.ValidateAsync(alert.Id, new ValidateAlertRequest(ValidationVote.Reject), fx.AddUser(name).Id);

        Assert.Equal(AlertStatus.False, fx.StatusOf(alert.Id));
        Assert.Equal(50 + ReputationService.AlertFalseByCommunity, fx.ReputationOf(reporter.Id)); // 50 − 3
    }

    [Fact]
    public async Task Validator_earns_five_points()
    {
        using var fx = new TestDb();
        var citizen = fx.AddUser("Citizen", reputation: 0);
        var alert = fx.AddAlert(fx.AddUser("Reporter").Id);
        var sut = NewService(fx);

        await sut.ValidateAsync(alert.Id, new ValidateAlertRequest(ValidationVote.Confirm), citizen.Id);

        Assert.Equal(ReputationService.ValidationCast, fx.ReputationOf(citizen.Id)); // +5
    }

    [Fact]
    public async Task Authority_resolving_awards_fifteen_and_writes_a_status_log()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter", reputation: 0);
        var authority = fx.AddUser("Authority");
        var alert = fx.AddAlert(reporter.Id, AlertStatus.InProgress);
        var sut = NewService(fx);

        await sut.ChangeStatusAsync(
            alert.Id, new ChangeStatusRequest(AlertStatus.Resolved, "Reubicado por Zoonosis"), authority.Id);

        Assert.Equal(AlertStatus.Resolved, fx.StatusOf(alert.Id));
        Assert.Equal(ReputationService.AlertResolved, fx.ReputationOf(reporter.Id)); // +15
        Assert.True(await fx.Db.AlertStatusLogs.AnyAsync(l => l.AlertId == alert.Id && l.AuthorityId == authority.Id));
    }

    [Fact]
    public async Task Authority_marking_false_penalizes_five()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter", reputation: 50);
        var authority = fx.AddUser("Authority");
        var alert = fx.AddAlert(reporter.Id);
        var sut = NewService(fx);

        await sut.ChangeStatusAsync(
            alert.Id, new ChangeStatusRequest(AlertStatus.False, "Era una bolsa, no un animal"), authority.Id);

        Assert.Equal(50 + ReputationService.AlertFalseByAuthority, fx.ReputationOf(reporter.Id)); // 50 − 5
    }

    [Fact]
    public async Task Cannot_change_status_of_a_closed_alert()
    {
        using var fx = new TestDb();
        var authority = fx.AddUser("Authority");
        var alert = fx.AddAlert(fx.AddUser("Reporter").Id, AlertStatus.Resolved);
        var sut = NewService(fx);

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            sut.ChangeStatusAsync(alert.Id, new ChangeStatusRequest(AlertStatus.InProgress, null), authority.Id));
        Assert.Equal(409, ex.StatusCode);
    }

    [Fact]
    public async Task Followed_returns_the_alert_with_its_category_loaded()
    {
        // Regresión: FollowedAsync antes hacía Include(Category) después de Select(f => f.Alert),
        // que EF Core ignora → Category null → NRE en el mapper → 500 en la pestaña "Seguidas".
        using var fx = new TestDb();
        var citizen = fx.AddUser("Citizen");
        var alert = fx.AddAlert(fx.AddUser("Reporter").Id);
        var sut = NewService(fx);

        await sut.FollowAsync(alert.Id, citizen.Id);

        var followed = await sut.FollowedAsync(citizen.Id);

        var item = Assert.Single(followed);
        Assert.Equal(alert.Id, item.Id);
        Assert.True(item.IsFollowing);
        Assert.False(string.IsNullOrEmpty(item.CategoryName));
    }

    [Fact]
    public async Task Owner_citizen_can_cancel_an_untouched_pending_alert()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var alert = fx.AddAlert(reporter.Id);
        var sut = NewService(fx);

        await sut.CancelAsync(alert.Id, reporter.Id, callerIsAuthority: false);

        Assert.Equal(AlertStatus.Cancelled, fx.StatusOf(alert.Id));
        // Cancelada → invisible en todos lados.
        Assert.Null(await sut.GetByIdAsync(alert.Id, reporter.Id, callerIsAuthority: false));
        Assert.Empty(await sut.MineAsync(reporter.Id));
    }

    [Fact]
    public async Task Guest_can_cancel_their_own_alert_by_token_subject()
    {
        using var fx = new TestDb();
        const string guestId = "guest-abc-123";
        var alert = fx.AddAlert(reporterId: null, anonymousReporterId: guestId);
        var sut = NewService(fx);

        await sut.CancelAsync(alert.Id, guestId, callerIsAuthority: false);

        Assert.Equal(AlertStatus.Cancelled, fx.StatusOf(alert.Id));
    }

    [Fact]
    public async Task Authority_can_cancel_any_untouched_pending_alert()
    {
        using var fx = new TestDb();
        var alert = fx.AddAlert(fx.AddUser("Reporter").Id);
        var sut = NewService(fx);

        await sut.CancelAsync(alert.Id, fx.AddUser("Authority").Id, callerIsAuthority: true);

        Assert.Equal(AlertStatus.Cancelled, fx.StatusOf(alert.Id));
    }

    [Fact]
    public async Task A_stranger_cannot_cancel_someone_elses_alert()
    {
        using var fx = new TestDb();
        var alert = fx.AddAlert(fx.AddUser("Reporter").Id);
        var sut = NewService(fx);

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            sut.CancelAsync(alert.Id, fx.AddUser("Stranger").Id, callerIsAuthority: false));
        Assert.Equal(403, ex.StatusCode);
        Assert.Equal(AlertStatus.Pending, fx.StatusOf(alert.Id));
    }

    [Fact]
    public async Task Cannot_cancel_once_the_alert_has_a_validation()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var alert = fx.AddAlert(reporter.Id);
        var sut = NewService(fx);
        await sut.ValidateAsync(alert.Id, new ValidateAlertRequest(ValidationVote.Confirm), fx.AddUser("C1").Id);

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            sut.CancelAsync(alert.Id, reporter.Id, callerIsAuthority: false));
        Assert.Equal(409, ex.StatusCode);
    }

    [Fact]
    public async Task Cancelling_an_already_cancelled_alert_returns_404()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var alert = fx.AddAlert(reporter.Id);
        var sut = NewService(fx);
        await sut.CancelAsync(alert.Id, reporter.Id, callerIsAuthority: false);

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            sut.CancelAsync(alert.Id, reporter.Id, callerIsAuthority: false));
        Assert.Equal(404, ex.StatusCode);
    }

    [Fact]
    public async Task Guest_reported_alert_auto_verifies_without_crashing()
    {
        using var fx = new TestDb();
        var alert = fx.AddAlert(reporterId: null); // guest reporter
        var sut = NewService(fx);

        foreach (var name in new[] { "C1", "C2", "C3" })
            await sut.ValidateAsync(alert.Id, new ValidateAlertRequest(ValidationVote.Confirm), fx.AddUser(name).Id);

        Assert.Equal(AlertStatus.Verified, fx.StatusOf(alert.Id));
    }

    [Fact]
    public async Task Reporter_cannot_validate_their_own_alert_returns_403()
    {
        // Integridad de reputación: un reportante registrado no puede confirmar/rechazar su propio
        // reporte. No se registra voto, el estado sigue Pending y no se otorgan puntos.
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter", reputation: 0);
        var alert = fx.AddAlert(reporter.Id);
        var sut = NewService(fx);

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            sut.ValidateAsync(alert.Id, new ValidateAlertRequest(ValidationVote.Confirm), reporter.Id));

        Assert.Equal(403, ex.StatusCode);
        Assert.False(await fx.Db.AlertValidations.AnyAsync(v => v.AlertId == alert.Id));
        Assert.Equal(AlertStatus.Pending, fx.StatusOf(alert.Id));
        Assert.Equal(0, fx.ReputationOf(reporter.Id));
    }

    [Fact]
    public async Task Guest_reporter_cannot_validate_their_own_anonymous_alert_returns_403()
    {
        // Caso invitado: el creador invitado, identificado por el sujeto del token, tampoco puede validar.
        using var fx = new TestDb();
        const string guestId = "guest-xyz-789";
        var alert = fx.AddAlert(reporterId: null, anonymousReporterId: guestId);
        var sut = NewService(fx);

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            sut.ValidateAsync(alert.Id, new ValidateAlertRequest(ValidationVote.Confirm), guestId));

        Assert.Equal(403, ex.StatusCode);
        Assert.False(await fx.Db.AlertValidations.AnyAsync(v => v.AlertId == alert.Id));
    }

    [Fact]
    public async Task Reporter_can_still_delete_after_a_blocked_self_validation()
    {
        // Con la autovalidación bloqueada, el reportante no puede agregar actividad a su propia
        // alerta, así que una alerta Pending sin actividad sigue siendo eliminable.
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var alert = fx.AddAlert(reporter.Id);
        var sut = NewService(fx);

        await Assert.ThrowsAsync<AppException>(() =>
            sut.ValidateAsync(alert.Id, new ValidateAlertRequest(ValidationVote.Confirm), reporter.Id));

        await sut.CancelAsync(alert.Id, reporter.Id, callerIsAuthority: false);
        Assert.Equal(AlertStatus.Cancelled, fx.StatusOf(alert.Id));
    }

    [Fact]
    public async Task Reporter_can_create_multiple_alerts_in_the_same_session()
    {
        // No hay regla de unicidad por reportante: un usuario puede reportar muchas veces.
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var categoryId = fx.Db.FaunaCategories.Where(c => c.IsActive).Select(c => c.Id).First();
        var sut = NewService(fx);

        CreateAlertRequest Req() =>
            new(categoryId, Priority.Medium, -27.45, -58.98, "Calle 1, Resistencia", null, null, null);

        var first = await sut.CreateAsync(Req(), reporter.Id, anonymousReporterId: null);
        var second = await sut.CreateAsync(Req(), reporter.Id, anonymousReporterId: null);

        Assert.NotEqual(first.Id, second.Id);
        Assert.Equal(2, (await sut.MineAsync(reporter.Id)).Count);
    }

    // Sanitización (XSS almacenado)

    [Fact]
    public async Task Creating_an_alert_strips_html_from_description_and_address()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var categoryId = fx.Db.FaunaCategories.Where(c => c.IsActive).Select(c => c.Id).First();
        var sut = NewService(fx);

        var request = new CreateAlertRequest(
            categoryId, Priority.Medium, -27.45, -58.98,
            Address: "Av. 9 de Julio 1200 <script>alert(1)</script>",
            Description: "<script>alert('xss')</script>Serpiente grande",
            PhotoUrl: null, OrganizationId: null);

        var created = await sut.CreateAsync(request, reporter.Id, anonymousReporterId: null);

        // No queda nada peligroso: sin tags, y el texto plano sobrevive.
        var stored = await fx.Db.Alerts.AsNoTracking().SingleAsync(a => a.Id == created.Id);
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
        var alert = fx.AddAlert(fx.AddUser("Reporter").Id, AlertStatus.InProgress);
        var sut = NewService(fx);

        await sut.ChangeStatusAsync(
            alert.Id,
            new ChangeStatusRequest(AlertStatus.Resolved, "<img src=x onerror=alert(1)>Reubicado"),
            authority.Id);

        var log = await fx.Db.AlertStatusLogs.AsNoTracking().SingleAsync(l => l.AlertId == alert.Id);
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
        SeedAlerts(fx, reporter.Id, count: 25);
        var sut = NewService(fx);

        var page1 = await sut.ListPagedAsync(
            new AlertFilters { Page = 1, PageSize = 10 }, reporter.Id);
        var page3 = await sut.ListPagedAsync(
            new AlertFilters { Page = 3, PageSize = 10 }, reporter.Id);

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
        SeedAlerts(fx, reporter.Id, count: 5);
        var sut = NewService(fx);

        var page = await sut.ListPagedAsync(new AlertFilters { Page = 1, PageSize = 5 }, reporter.Id);

        var createdAt = page.Items.Select(i => i.CreatedAt).ToList();
        Assert.Equal(createdAt.OrderByDescending(d => d).ToList(), createdAt);
    }

    [Fact]
    public async Task Paged_listing_clamps_page_size_and_defaults_when_unset()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        SeedAlerts(fx, reporter.Id, count: 3);
        var sut = NewService(fx);

        var clamped = await sut.ListPagedAsync(
            new AlertFilters { Page = 1, PageSize = 9999 }, reporter.Id);
        Assert.Equal(100, clamped.PageSize); // clamped to MaxPageSize

        var defaulted = await sut.ListPagedAsync(new AlertFilters(), reporter.Id);
        Assert.Equal(1, defaulted.Page);
        Assert.Equal(20, defaulted.PageSize); // DefaultPageSize
    }

    [Fact]
    public async Task Paged_listing_filters_by_status_in_the_database()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        SeedAlerts(fx, reporter.Id, count: 6, status: AlertStatus.Pending);
        SeedAlerts(fx, reporter.Id, count: 4, status: AlertStatus.Resolved);
        var sut = NewService(fx);

        var resolved = await sut.ListPagedAsync(
            new AlertFilters { Page = 1, PageSize = 50, Status = AlertStatus.Resolved }, reporter.Id);

        Assert.Equal(4, resolved.Total);
        Assert.All(resolved.Items, i => Assert.Equal(nameof(AlertStatus.Resolved), i.Status));
    }

    // Inserta `count` alertas con CreatedAt estrictamente decreciente.
    private static void SeedAlerts(
        TestDb fx, string reporterId, int count, AlertStatus status = AlertStatus.Pending)
    {
        var categoryId = fx.Db.FaunaCategories.Where(c => c.IsActive).Select(c => c.Id).First();
        var now = DateTime.UtcNow;
        for (var i = 0; i < count; i++)
        {
            fx.Db.Alerts.Add(new Alert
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
    private sealed class FailingAlertService : AlertService
    {
        public FailingAlertService(TestDb fx, IAlertRealtimeNotifier notifier)
            : base(fx.Db, new ReputationService(fx.Db), notifier, new RecordingNotificationService(), new TextSanitizer()) { }

        protected override Task AddInitialStatusLogAsync(Alert alert, CancellationToken ct)
            => throw new InvalidOperationException("Simulated mid-transaction failure.");
    }

    [Fact]
    public async Task Creating_an_alert_writes_its_initial_status_log_atomically()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var categoryId = fx.Db.FaunaCategories.Where(c => c.IsActive).Select(c => c.Id).First();
        var sut = NewService(fx);

        var created = await sut.CreateAsync(
            new CreateAlertRequest(categoryId, Priority.Medium, -27.45, -58.98, "Calle 1", null, null, null),
            reporter.Id, anonymousReporterId: null);

        var log = Assert.Single(await fx.Db.AlertStatusLogs.Where(l => l.AlertId == created.Id).ToListAsync());
        Assert.Equal(AlertStatus.Pending, log.NewStatus);
        Assert.Null(log.AuthorityId); // creation is a system event, not an authority action
    }

    [Fact]
    public async Task Alert_creation_rolls_back_both_rows_when_the_initial_log_fails()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var categoryId = fx.Db.FaunaCategories.Where(c => c.IsActive).Select(c => c.Id).First();
        var sut = new FailingAlertService(fx, new RecordingRealtimeNotifier());

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            sut.CreateAsync(
                new CreateAlertRequest(categoryId, Priority.Medium, -27.45, -58.98, "Calle 1", null, null, null),
                reporter.Id, anonymousReporterId: null));

        // Ni la cabecera ni el detalle deben sobrevivir a una falla parcial.
        Assert.Equal(0, await fx.Db.Alerts.CountAsync());
        Assert.Equal(0, await fx.Db.AlertStatusLogs.CountAsync());
    }
}
