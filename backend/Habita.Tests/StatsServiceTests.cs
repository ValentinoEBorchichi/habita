using System.Text;
using Habita.API.Models.Enums;
using Habita.API.Services;

namespace Habita.Tests;

public class StatsServiceTests
{
    static StatsServiceTests()
        // QuestPDF necesita una licencia fijada antes de generar cualquier PDF (igual que Program.cs).
        => QuestPDF.Settings.License = QuestPDF.Infrastructure.LicenseType.Community;

    [Fact]
    public async Task Summary_counts_active_urgent_and_resolved()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        fx.AddReport(reporter.Id, ReportStatus.Pending);
        fx.AddReport(reporter.Id, ReportStatus.Verified);
        fx.AddReport(reporter.Id, ReportStatus.InProgress);
        fx.AddReport(reporter.Id, ReportStatus.Resolved);
        fx.AddReport(reporter.Id, ReportStatus.False);
        var sut = new StatsService(fx.Db);

        var summary = await sut.GetSummaryAsync(StatsPeriod.Week);

        Assert.Equal(3, summary.TotalActive); // Pending + Verified + InProgress
        Assert.Equal(3, summary.Urgent);       // AddReport is High priority → all active are urgent
        Assert.Equal(1, summary.ResolvedInPeriod);
    }

    [Fact]
    public async Task ByStatus_is_a_full_snapshot_not_period_scoped()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        var old = fx.AddReport(reporter.Id, ReportStatus.Pending);
        // Se la lleva bien fuera de la ventana de la semana: igual debe aparecer en la foto por estado.
        old.CreatedAt = DateTime.UtcNow.AddDays(-200);
        fx.Db.SaveChanges();
        fx.AddReport(reporter.Id, ReportStatus.Resolved);
        var sut = new StatsService(fx.Db);

        var summary = await sut.GetSummaryAsync(StatsPeriod.Week);

        Assert.Equal(1, summary.ByStatus.Pending);  // the 200-day-old report still counts
        Assert.Equal(1, summary.ByStatus.Resolved);
        Assert.Equal(1, summary.NewInPeriod);        // only the recent one is "new in period"
    }

    [Fact]
    public async Task Cancelled_reports_are_excluded_everywhere()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        fx.AddReport(reporter.Id, ReportStatus.Pending);
        fx.AddReport(reporter.Id, ReportStatus.Cancelled);
        var sut = new StatsService(fx.Db);

        var summary = await sut.GetSummaryAsync(StatsPeriod.Week);
        var byCategory = await sut.GetByCategoryAsync(StatsPeriod.Week);
        var heatmap = await sut.GetHeatmapAsync(StatsPeriod.Week);

        Assert.Equal(1, summary.TotalActive);
        Assert.Equal(0, summary.ByStatus.Verified);
        Assert.Equal(1, byCategory.Sum(c => c.Count)); // cancelled not counted
        Assert.Equal(1, heatmap.Sum(p => p.Weight));   // cancelled not plotted
    }

    [Fact]
    public async Task ByCategory_groups_and_resolves_names()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        fx.AddReport(reporter.Id, ReportStatus.Pending);
        fx.AddReport(reporter.Id, ReportStatus.Verified);
        var sut = new StatsService(fx.Db);

        var byCategory = await sut.GetByCategoryAsync(StatsPeriod.Week);

        var row = Assert.Single(byCategory); // both share the seed's first active category
        Assert.Equal(2, row.Count);
        Assert.False(string.IsNullOrWhiteSpace(row.CategoryName));
    }

    [Fact]
    public async Task Heatmap_weights_co_located_reports()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        fx.AddReport(reporter.Id, ReportStatus.Pending);  // same coords (Resistencia fallback)
        fx.AddReport(reporter.Id, ReportStatus.Verified);
        var sut = new StatsService(fx.Db);

        var heatmap = await sut.GetHeatmapAsync(StatsPeriod.Week);

        var point = Assert.Single(heatmap);
        Assert.Equal(2, point.Weight);
    }

    [Fact]
    public async Task ExportPdf_returns_a_pdf_document()
    {
        using var fx = new TestDb();
        var reporter = fx.AddUser("Reporter");
        fx.AddReport(reporter.Id, ReportStatus.Pending);
        var sut = new StatsService(fx.Db);

        var bytes = await sut.ExportPdfAsync(StatsPeriod.Month);

        Assert.NotEmpty(bytes);
        Assert.Equal("%PDF", Encoding.ASCII.GetString(bytes, 0, 4)); // PDF magic header
    }
}
