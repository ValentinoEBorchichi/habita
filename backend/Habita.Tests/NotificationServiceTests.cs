using Habita.API.Infrastructure;
using Habita.API.Models;
using Habita.API.Models.Enums;
using Habita.API.Services;

namespace Habita.Tests;

public class NotificationServiceTests
{
    // Fake de FCM: nunca toca Firebase real. Los tokens pasados en invalidTokens simulan un
    // MessagingErrorCode.Unregistered/InvalidArgument (dispositivo desinstaló la app, etc.).
    private sealed class FakePushMessagingClient : IPushMessagingClient
    {
        private readonly HashSet<string> _invalidTokens;
        public List<PushMessage> Sent { get; } = [];

        public FakePushMessagingClient(IEnumerable<string>? invalidTokens = null)
            => _invalidTokens = invalidTokens?.ToHashSet() ?? [];

        public Task<IReadOnlyList<PushSendResult>> SendAsync(
            IReadOnlyList<PushMessage> messages, CancellationToken ct = default)
        {
            Sent.AddRange(messages);
            IReadOnlyList<PushSendResult> results = messages
                .Select(m => new PushSendResult(
                    m.Token, Success: !_invalidTokens.Contains(m.Token), TokenInvalid: _invalidTokens.Contains(m.Token)))
                .ToList();
            return Task.FromResult(results);
        }
    }

    [Fact]
    public async Task NotifyAuthorities_writes_an_in_app_row_for_every_authority_but_only_pushes_registered_tokens()
    {
        using var fx = new TestDb();
        var authorityWithToken = fx.AddUserWithRole("Auth con token", UserRole.Authority);
        var authorityWithoutToken = fx.AddUserWithRole("Auth sin token", UserRole.Authority);
        var citizen = fx.AddUserWithRole("Ciudadano", UserRole.Citizen); // no debería recibir nada
        fx.Db.PushTokens.Add(new PushToken
        {
            Id = Guid.NewGuid(), UserId = authorityWithToken.Id, FcmToken = "token-1",
            Platform = "android", CreatedAt = DateTime.UtcNow,
        });
        fx.Db.SaveChanges();

        var alert = fx.AddAlert(reporterId: null);
        alert.Category = fx.Db.FaunaCategories.First(c => c.Id == alert.CategoryId);

        var push = new FakePushMessagingClient();
        var sut = new NotificationService(fx.Db, push);

        await sut.NotifyAuthoritiesOfHighPriorityAlertAsync(alert);

        var notifications = fx.Db.Notifications.ToList();
        Assert.Equal(2, notifications.Count); // una fila in-app por autoridad, tenga o no token
        Assert.Contains(notifications, n => n.UserId == authorityWithToken.Id);
        Assert.Contains(notifications, n => n.UserId == authorityWithoutToken.Id);
        Assert.DoesNotContain(notifications, n => n.UserId == citizen.Id);

        Assert.Single(push.Sent); // el push solo llega a quien tiene token registrado
        Assert.Equal("token-1", push.Sent[0].Token);
    }

    [Fact]
    public async Task NotifyStatusChanged_reaches_the_reporter_and_the_followers()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var follower = fx.AddUser("Follower");
        var alert = fx.AddAlert(reporter.Id, AlertStatus.InProgress);
        fx.Db.AlertFollows.Add(new AlertFollow
        {
            Id = Guid.NewGuid(), AlertId = alert.Id, UserId = follower.Id, CreatedAt = DateTime.UtcNow,
        });
        fx.Db.SaveChanges();

        var sut = new NotificationService(fx.Db, new FakePushMessagingClient());

        await sut.NotifyStatusChangedAsync(alert);

        var recipientIds = fx.Db.Notifications.Select(n => n.UserId).ToList();
        Assert.Equal(2, recipientIds.Count);
        Assert.Contains(reporter.Id, recipientIds);
        Assert.Contains(follower.Id, recipientIds);
    }

    [Fact]
    public async Task NotifyStatusChanged_with_a_guest_reporter_and_no_followers_sends_nothing()
    {
        using var fx = new TestDb();
        // Reportante invitado: ReporterId null, solo el sujeto sintético del JWT guest.
        var alert = fx.AddAlert(reporterId: null, anonymousReporterId: "guest-subject-1");

        var push = new FakePushMessagingClient();
        var sut = new NotificationService(fx.Db, push);

        await sut.NotifyStatusChangedAsync(alert);

        Assert.Empty(fx.Db.Notifications);
        Assert.Empty(push.Sent);
    }

    [Fact]
    public async Task A_token_FCM_reports_as_invalid_gets_deleted_from_PushTokens()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var alert = fx.AddAlert(reporter.Id, AlertStatus.Resolved);
        fx.Db.PushTokens.Add(new PushToken
        {
            Id = Guid.NewGuid(), UserId = reporter.Id, FcmToken = "dead-token",
            Platform = "android", CreatedAt = DateTime.UtcNow,
        });
        fx.Db.SaveChanges();

        var push = new FakePushMessagingClient(invalidTokens: ["dead-token"]);
        var sut = new NotificationService(fx.Db, push);

        await sut.NotifyStatusChangedAsync(alert);

        Assert.Empty(fx.Db.PushTokens);
    }

    [Fact]
    public async Task ListAsync_returns_only_the_caller_own_notifications_most_recent_first()
    {
        using var fx = new TestDb();
        var user = fx.AddUser("User");
        var other = fx.AddUser("Other");
        var now = DateTime.UtcNow;
        fx.Db.Notifications.AddRange(
            NewNotification(user.Id, "Vieja", now.AddMinutes(-10)),
            NewNotification(user.Id, "Nueva", now),
            NewNotification(other.Id, "Ajena", now));
        fx.Db.SaveChanges();

        var sut = new NotificationService(fx.Db, new FakePushMessagingClient());
        var result = await sut.ListAsync(user.Id);

        Assert.Equal(2, result.Count);
        Assert.Equal("Nueva", result[0].Title); // más reciente primero
    }

    [Fact]
    public async Task MarkReadAsync_rejects_a_notification_that_is_not_the_caller_own()
    {
        using var fx = new TestDb();
        var owner = fx.AddUser("Owner");
        var other = fx.AddUser("Other");
        var notification = NewNotification(owner.Id, "t", DateTime.UtcNow);
        fx.Db.Notifications.Add(notification);
        fx.Db.SaveChanges();

        var sut = new NotificationService(fx.Db, new FakePushMessagingClient());

        await Assert.ThrowsAsync<AppException>(() => sut.MarkReadAsync(notification.Id, other.Id));
    }

    private static Notification NewNotification(string userId, string title, DateTime createdAt) => new()
    {
        Id = Guid.NewGuid(),
        UserId = userId,
        Type = NotificationType.AlertStatusChanged,
        Title = title,
        Body = "body",
        CreatedAt = createdAt,
    };
}
