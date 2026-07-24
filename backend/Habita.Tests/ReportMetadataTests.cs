using System.Text.Json;
using Habita.API.DTOs.Notifications;
using Habita.API.DTOs.Reports;
using Habita.API.Infrastructure;
using Habita.API.Models;
using Habita.API.Models.Metadata;
using Habita.API.Services;
using Habita.API.Models.Enums;

namespace Habita.Tests;

// Bloque A: metadata específica de módulo (columna JSONB Reports.Metadata) y seed de Modules.
// Bloque D: el wire (CreateReportRequest.Metadata / ReportDetailDto.Metadata) se generalizó a
// JsonElement — estos tests prueban que el MISMO mecanismo sirve para Fauna y para Baches sin
// ningún if especial por módulo (antes el DTO forzaba todo al shape de Fauna).
public class ReportMetadataTests
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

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

    private static CreateReportRequest NewRequest(TestDb fx, int categoryId, JsonElement? metadata)
        => new(categoryId, Priority.Medium, -27.45, -58.98, "Test 123, Resistencia", null, null, null, metadata);

    private static int FaunaCategoryId(TestDb fx)
        => fx.Db.Categories.First(c => c.ModuleId == Module.FaunaId && c.IsActive).Id;

    private static int BachesCategoryId(TestDb fx)
        => fx.Db.Categories.Single(c => c.ModuleId == Module.BachesId && c.Slug == "bache-pequeno").Id;

    [Fact]
    public async Task Fauna_metadata_round_trips_from_create_to_detail()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var sut = NewService(fx);
        var metadata = JsonSerializer.SerializeToElement(new FaunaReportMetadata { AnimalSeemsInjured = true }, JsonOptions);

        var detail = await sut.CreateAsync(NewRequest(fx, FaunaCategoryId(fx), metadata), reporter.Id, null);

        Assert.NotNull(detail.Metadata);
        var roundTripped = detail.Metadata!.Value.Deserialize<FaunaReportMetadata>(JsonOptions);
        Assert.True(roundTripped!.AnimalSeemsInjured);

        // Persistido como JSON camelCase en la columna Metadata.
        var stored = fx.Db.Reports.Single(r => r.Id == detail.Id).MetadataJson;
        Assert.Contains("animalSeemsInjured", stored);
    }

    // La prueba central de este bloque: un SEGUNDO módulo con un shape totalmente distinto
    // (nada de AnimalSeemsInjured) pasa por el mismo CreateAsync/ReportMapper sin ningún cambio
    // de código — si esto pasa, el mecanismo es genérico de verdad.
    [Fact]
    public async Task Baches_metadata_round_trips_through_the_same_generic_mechanism()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var sut = NewService(fx);
        var metadata = JsonSerializer.SerializeToElement(
            new BachesReportMetadata { BlocksLane = true, EstimatedSizeCm = 40, IsMainRoad = false },
            JsonOptions);

        var detail = await sut.CreateAsync(NewRequest(fx, BachesCategoryId(fx), metadata), reporter.Id, null);

        Assert.NotNull(detail.Metadata);
        var roundTripped = detail.Metadata!.Value.Deserialize<BachesReportMetadata>(JsonOptions);
        Assert.True(roundTripped!.BlocksLane);
        Assert.Equal(40, roundTripped.EstimatedSizeCm);
        Assert.False(roundTripped.IsMainRoad);

        var stored = fx.Db.Reports.Single(r => r.Id == detail.Id).MetadataJson;
        Assert.Contains("blocksLane", stored);
        Assert.Contains("estimatedSizeCm", stored);
        Assert.DoesNotContain("animalSeemsInjured", stored); // nada del shape de Fauna se coló
    }

    [Fact]
    public async Task Report_without_metadata_stores_and_returns_null()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var sut = NewService(fx);

        var detail = await sut.CreateAsync(NewRequest(fx, FaunaCategoryId(fx), metadata: null), reporter.Id, null);

        Assert.Null(detail.Metadata);
        Assert.Null(fx.Db.Reports.Single(r => r.Id == detail.Id).MetadataJson);
    }

    [Fact]
    public void Unexpected_json_degrades_to_null_instead_of_throwing()
    {
        Assert.Null(ReportMetadataJson.Parse(null));
        Assert.Null(ReportMetadataJson.Parse(""));
        Assert.Null(ReportMetadataJson.Parse("{not json"));
    }

    [Fact]
    public void Modules_seed_has_fauna_and_baches_with_all_categories_assigned()
    {
        using var fx = new TestDb();

        var modules = fx.Db.Modules.OrderBy(m => m.Id).ToList();
        Assert.Equal(2, modules.Count);
        Assert.Equal(Module.FaunaId, modules[0].Id);
        Assert.Equal("fauna", modules[0].Key);
        Assert.Equal(Module.BachesId, modules[1].Id);
        Assert.Equal("baches", modules[1].Key);
        Assert.All(modules, m => Assert.True(m.IsActive));

        var categories = fx.Db.Categories.ToList();
        Assert.True(categories.Count > 0);
        Assert.All(categories, c => Assert.True(c.ModuleId == Module.FaunaId || c.ModuleId == Module.BachesId));
        Assert.Contains(categories, c => c.ModuleId == Module.BachesId);
    }
}
