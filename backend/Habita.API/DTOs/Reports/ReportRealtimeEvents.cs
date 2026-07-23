namespace Habita.API.DTOs.Reports;

// Payload compacto para los eventos SignalR ReportStatusChanged y ReportConfirmationsUpdated.
// A propósito sin campos por usuario (IsMine/HasValidated/CanDelete): se envían a todo un grupo,
// así el cliente parchea los campos compartidos en su caché y recarga el detalle para reconciliar
// los propios. Status es string para coincidir con el contrato del cliente.
// Bloque C: la propiedad es ReportId (JSON "reportId"), alineada con la entidad Report
// (antes AlertId/"alertId", congelada hasta este bloque). El cliente lee payload.reportId.
public record ReportRealtimeStatus(
    Guid ReportId,
    string Status,
    int ConfirmationsCount,
    int FalseCount,
    DateTime UpdatedAt);
