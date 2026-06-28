using Habita.API.DTOs.Alerts;
using Habita.API.Infrastructure;
using Habita.API.Models;
using Habita.API.Models.Enums;
using Habita.API.Services;
using Microsoft.EntityFrameworkCore;

namespace Habita.Tests;

public class AlertServiceTests
{
    private static AlertService NewService(TestDb fx)
        => new(fx.Db, new ReputationService(fx.Db));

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
        // Regression: FollowedAsync used to Include(Category) after Select(f => f.Alert),
        // which EF Core ignores → Category null → NRE in the mapper → 500 on the "Seguidas" tab.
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
        // Cancelled → invisible everywhere.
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
}
