using Habita.API.DTOs.Reports;
using Habita.API.Hubs;
using Habita.API.Models;
using Microsoft.AspNetCore.SignalR;

namespace Habita.API.Services;

// Emite los eventos de tiempo real de los reportes a los grupos de SignalR correctos. Deja la
// parte del hub fuera de ReportService para que la lógica de dominio no dependa de SignalR y sea
// testeable (los tests inyectan una implementación vacía).
public interface IReportRealtimeNotifier
{
    // Apareció un reporte nuevo de prioridad alta en su zona → se empuja al mapa.
    Task NewReportNearbyAsync(Report report, ReportListItemDto listItem, CancellationToken ct = default);

    // Cambiaron las confirmaciones/rechazos → se actualiza a quienes ven el detalle.
    Task ConfirmationsUpdatedAsync(Report report, CancellationToken ct = default);

    // Cambió el estado del reporte → se actualiza el detalle y el mapa.
    Task StatusChangedAsync(Report report, CancellationToken ct = default);
}

public sealed class ReportRealtimeNotifier : IReportRealtimeNotifier
{
    private readonly IHubContext<ReportsHub> _hub;

    public ReportRealtimeNotifier(IHubContext<ReportsHub> hub) => _hub = hub;

    // Los grupos se arman con el tenant del propio reporte (Bloque B): el evento solo llega a
    // suscriptores de ese tenant, nunca a los de otro municipio.
    public Task NewReportNearbyAsync(Report report, ReportListItemDto listItem, CancellationToken ct = default) =>
        _hub.Clients.Group(ReportGroups.Area(report.TenantId, report.Latitude, report.Longitude))
            .SendAsync("NewReportNearby", listItem, ct);

    public Task ConfirmationsUpdatedAsync(Report report, CancellationToken ct = default) =>
        _hub.Clients.Group(ReportGroups.Report(report.TenantId, report.Id))
            .SendAsync("ReportConfirmationsUpdated", ToStatus(report), ct);

    public async Task StatusChangedAsync(Report report, CancellationToken ct = default)
    {
        var payload = ToStatus(report);
        // Se avisa al grupo del detalle y al de la zona: un cambio de estado puede cambiar el badge
        // en el detalle y agregar/quitar un marcador en el mapa.
        await _hub.Clients.Group(ReportGroups.Report(report.TenantId, report.Id)).SendAsync("ReportStatusChanged", payload, ct);
        await _hub.Clients.Group(ReportGroups.Area(report.TenantId, report.Latitude, report.Longitude))
            .SendAsync("ReportStatusChanged", payload, ct);
    }

    private static ReportRealtimeStatus ToStatus(Report report) => new(
        report.Id,
        report.Status.ToString(),
        report.ConfirmationsCount,
        report.FalseCount,
        report.UpdatedAt);
}
