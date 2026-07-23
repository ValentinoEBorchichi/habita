using Habita.API.DTOs.Notifications;
using Habita.API.DTOs.Reports;
using Habita.API.Infrastructure;
using Habita.API.Models;
using Habita.API.Models.Metadata;
using Habita.API.Services;
using Habita.API.Models.Enums;

namespace Habita.Tests;

// Bloque A: metadata específica de módulo (columna JSONB Reports.Metadata) y seed de Modules.
public class ReportMetadataTests
{
    private static ReportService NewService(TestDb fx)
        => new(fx.Db, new ReputationService(fx.Db), new NoopRealtimeNotifier(),
            new NoopNotificationService(), new TextSanitizer());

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

    private static CreateReportRequest NewRequest(TestDb fx, FaunaReportMetadata? metadata)
    {
        var categoryId = fx.Db.Categories.Where(c => c.IsActive).Select(c => c.Id).First();
        return new CreateReportRequest(
            categoryId, Priority.Medium, -27.45, -58.98, "Test 123, Resistencia",
            null, null, null, metadata);
    }

    [Fact]
    public async Task Metadata_round_trips_from_create_to_detail()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var sut = NewService(fx);

        var detail = await sut.CreateAsync(
            NewRequest(fx, new FaunaReportMetadata { AnimalSeemsInjured = true }), reporter.Id, null);

        Assert.NotNull(detail.Metadata);
        Assert.True(detail.Metadata!.AnimalSeemsInjured);

        // Persistido como JSON camelCase en la columna Metadata.
        var stored = fx.Db.Reports.Single(r => r.Id == detail.Id).MetadataJson;
        Assert.Contains("animalSeemsInjured", stored);
    }

    [Fact]
    public async Task Report_without_metadata_stores_and_returns_null()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var sut = NewService(fx);

        var detail = await sut.CreateAsync(NewRequest(fx, metadata: null), reporter.Id, null);

        Assert.Null(detail.Metadata);
        Assert.Null(fx.Db.Reports.Single(r => r.Id == detail.Id).MetadataJson);
    }

    [Fact]
    public void Unexpected_json_degrades_to_null_instead_of_throwing()
    {
        Assert.Null(ReportMetadataJson.TryDeserializeFauna(null));
        Assert.Null(ReportMetadataJson.TryDeserializeFauna(""));
        Assert.Null(ReportMetadataJson.TryDeserializeFauna("{not json"));
    }

    [Fact]
    public void Modules_seed_exists_and_all_categories_belong_to_fauna()
    {
        using var fx = new TestDb();

        var fauna = fx.Db.Modules.Single();
        Assert.Equal(Module.FaunaId, fauna.Id);
        Assert.Equal("fauna", fauna.Key);
        Assert.True(fauna.IsActive);

        Assert.True(fx.Db.Categories.Any());
        Assert.All(fx.Db.Categories.ToList(), c => Assert.Equal(Module.FaunaId, c.ModuleId));
    }
}
