using Habita.API.DTOs.Stats;
using Habita.API.Models.Enums;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace Habita.API.Services;

// Una fila de alerta en la tabla del PDF (muestra del período).
public record StatsReportRow(DateTime CreatedAt, string CategoryName, Priority Priority, ReportStatus Status, string Address);

// Todo lo que necesita el PDF, recolectado por StatsService (mantiene el documento puro).
public record StatsReportData(
    StatsPeriod Period,
    DateTime GeneratedAtUtc,
    StatsSummaryDto Summary,
    IReadOnlyList<CategoryCountDto> ByCategory,
    IReadOnlyList<StatsReportRow> Reports);

// Reporte de estadísticas en PDF con QuestPDF: encabezado de marca, período, resumen numérico,
// desglose por estado, tabla de alertas y conteos por categoría.
public static class StatsReportDocument
{
    // Colores de marca del sistema de diseño.
    private const string Brand = "#1A6B47";
    private const string BrandLight = "#E8F3EE";
    private const string Ink = "#1A2420";
    private const string Muted = "#51635B";
    private const string High = "#C42B2B";
    private const string Med = "#E8920C";
    private const string Low = "#0B7A52";

    public static byte[] Render(StatsReportData data) =>
        Document.Create(doc =>
        {
            doc.Page(page =>
            {
                page.Size(PageSizes.A4);
                page.Margin(0);
                page.DefaultTextStyle(t => t.FontSize(10).FontColor(Ink));

                page.Header().Element(c => Header(c, data));
                page.Content().PaddingHorizontal(36).PaddingVertical(20).Element(c => Body(c, data));
                page.Footer().PaddingHorizontal(36).PaddingBottom(16).Row(row =>
                {
                    row.RelativeItem().Text("Habita · Fauna urbana de Resistencia, Chaco")
                        .FontSize(8).FontColor(Muted);
                    row.ConstantItem(120).AlignRight().Text(t =>
                    {
                        t.Span("Página ").FontSize(8).FontColor(Muted);
                        t.CurrentPageNumber().FontSize(8).FontColor(Muted);
                        t.Span(" / ").FontSize(8).FontColor(Muted);
                        t.TotalPages().FontSize(8).FontColor(Muted);
                    });
                });
            });
        }).GeneratePdf();

    private static void Header(IContainer container, StatsReportData data) =>
        container.Background(Brand).PaddingHorizontal(36).PaddingVertical(24).Row(row =>
        {
            row.RelativeItem().Column(col =>
            {
                col.Item().Text("Habita").FontSize(26).Bold().FontColor(Colors.White);
                col.Item().Text("Reporte de estadísticas").FontSize(13).FontColor("#D6EDE3");
            });
            row.ConstantItem(180).AlignRight().Column(col =>
            {
                col.Item().Text(PeriodLabel(data.Period)).FontSize(13).Bold().FontColor(Colors.White);
                col.Item().Text($"Generado: {data.GeneratedAtUtc:dd/MM/yyyy HH:mm} UTC")
                    .FontSize(8).FontColor("#D6EDE3");
            });
        });

    private static void Body(IContainer container, StatsReportData data) =>
        container.Column(col =>
        {
            col.Spacing(20);

            // Tarjetas de resumen numérico.
            var s = data.Summary;
            col.Item().Row(row =>
            {
                row.Spacing(10);
                SummaryCard(row.RelativeItem(), "Activas", s.TotalActive, Brand);
                SummaryCard(row.RelativeItem(), "Urgentes", s.Urgent, High);
                SummaryCard(row.RelativeItem(), "Resueltas", s.ResolvedInPeriod, Low);
                SummaryCard(row.RelativeItem(), "Nuevas", s.NewInPeriod, Med);
            });

            // Desglose por estado (foto completa).
            col.Item().Element(c => SectionTitle(c, "Estado actual de las alertas"));
            col.Item().Element(c => StatusTable(c, s.ByStatus));

            // Tabla de alertas (muestra del período).
            col.Item().Element(c => SectionTitle(c, $"Alertas del período ({data.Reports.Count})"));
            col.Item().Element(c => ReportsTable(c, data.Reports));

            // Por categoría.
            col.Item().Element(c => SectionTitle(c, "Alertas por categoría"));
            col.Item().Element(c => CategoryTable(c, data.ByCategory));
        });

    private static void SummaryCard(IContainer container, string label, int value, string color) =>
        container.Background(BrandLight).Border(1).BorderColor("#D6EDE3")
            .Padding(12).Column(col =>
            {
                col.Item().Text(value.ToString()).FontSize(24).Bold().FontColor(color);
                col.Item().Text(label).FontSize(10).FontColor(Muted);
            });

    private static void SectionTitle(IContainer container, string text) =>
        container.PaddingBottom(2).Text(text).FontSize(13).Bold().FontColor(Ink);

    private static void StatusTable(IContainer container, StatusBreakdownDto b) =>
        container.Row(row =>
        {
            row.Spacing(8);
            StatusPill(row.RelativeItem(), "Pendientes", b.Pending, Med);
            StatusPill(row.RelativeItem(), "Verificadas", b.Verified, Brand);
            StatusPill(row.RelativeItem(), "En camino", b.InProgress, "#2456C8");
            StatusPill(row.RelativeItem(), "Resueltas", b.Resolved, Low);
            StatusPill(row.RelativeItem(), "Falsas", b.False, High);
        });

    private static void StatusPill(IContainer container, string label, int value, string color) =>
        container.Border(1).BorderColor("#D9E2DD").Padding(8).Column(col =>
        {
            col.Item().Text(value.ToString()).FontSize(16).Bold().FontColor(color);
            col.Item().Text(label).FontSize(8).FontColor(Muted);
        });

    private static void ReportsTable(IContainer container, IReadOnlyList<StatsReportRow> rows)
    {
        if (rows.Count == 0)
        {
            container.Text("Sin alertas en el período.").FontColor(Muted).Italic();
            return;
        }

        container.Table(table =>
        {
            table.ColumnsDefinition(c =>
            {
                c.ConstantColumn(80);  // fecha
                c.RelativeColumn(2);   // categoría
                c.ConstantColumn(70);  // prioridad
                c.ConstantColumn(80);  // estado
                c.RelativeColumn(3);   // dirección
            });

            table.Header(h =>
            {
                HeaderCell(h.Cell(), "Fecha");
                HeaderCell(h.Cell(), "Categoría");
                HeaderCell(h.Cell(), "Prioridad");
                HeaderCell(h.Cell(), "Estado");
                HeaderCell(h.Cell(), "Dirección");
            });

            foreach (var r in rows)
            {
                BodyCell(table.Cell(), r.CreatedAt.ToString("dd/MM/yy"));
                BodyCell(table.Cell(), r.CategoryName);
                table.Cell().Element(CellBox).Text(PriorityLabel(r.Priority))
                    .FontSize(9).FontColor(PriorityColor(r.Priority)).Bold();
                BodyCell(table.Cell(), StatusLabel(r.Status));
                BodyCell(table.Cell(), r.Address);
            }
        });
    }

    private static void CategoryTable(IContainer container, IReadOnlyList<CategoryCountDto> rows)
    {
        if (rows.Count == 0)
        {
            container.Text("Sin datos por categoría en el período.").FontColor(Muted).Italic();
            return;
        }

        container.Table(table =>
        {
            table.ColumnsDefinition(c =>
            {
                c.RelativeColumn(4);
                c.ConstantColumn(70);
            });
            table.Header(h =>
            {
                HeaderCell(h.Cell(), "Categoría");
                HeaderCell(h.Cell(), "Cantidad");
            });
            foreach (var r in rows)
            {
                BodyCell(table.Cell(), r.CategoryName);
                table.Cell().Element(CellBox).Text(r.Count.ToString()).Bold();
            }
        });
    }

    private static void HeaderCell(IContainer container, string text) =>
        container.Background(Brand).Padding(6).Text(text).FontSize(9).Bold().FontColor(Colors.White);

    private static void BodyCell(IContainer container, string text) =>
        container.Element(CellBox).Text(text).FontSize(9);

    private static IContainer CellBox(IContainer container) =>
        container.BorderBottom(1).BorderColor("#EEF2F0").PaddingVertical(5).PaddingHorizontal(6);

    private static string PeriodLabel(StatsPeriod p) => p switch
    {
        StatsPeriod.Week => "Última semana",
        StatsPeriod.Month => "Último mes",
        StatsPeriod.Year => "Último año",
        _ => "Última semana",
    };

    private static string PriorityLabel(Priority p) => p switch
    {
        Priority.High => "Alta",
        Priority.Medium => "Media",
        Priority.Low => "Baja",
        _ => p.ToString(),
    };

    private static string PriorityColor(Priority p) => p switch
    {
        Priority.High => High,
        Priority.Medium => Med,
        Priority.Low => Low,
        _ => Ink,
    };

    private static string StatusLabel(ReportStatus s) => s switch
    {
        ReportStatus.Pending => "Pendiente",
        ReportStatus.Verified => "Verificada",
        ReportStatus.InProgress => "En camino",
        ReportStatus.Resolved => "Resuelta",
        ReportStatus.False => "Falsa",
        ReportStatus.Cancelled => "Cancelada",
        _ => s.ToString(),
    };
}
