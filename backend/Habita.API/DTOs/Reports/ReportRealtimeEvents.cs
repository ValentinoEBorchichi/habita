namespace Habita.API.DTOs.Reports;

// Payload compacto para los eventos SignalR AlertStatusChanged y AlertConfirmationsUpdated.
// A propósito sin campos por usuario (IsMine/HasValidated/CanDelete): se envían a todo un grupo,
// así el cliente parchea los campos compartidos en su caché y recarga el detalle para reconciliar
// los propios. Status es string para coincidir con el contrato del cliente.
// ⚠️ Wire congelado (Bloque A): la propiedad se llama AlertId (JSON "alertId") aunque la
// entidad ya es Report — el cliente lee payload.alertId. Renombrar recién en Bloque C.
public record ReportRealtimeStatus(
    Guid AlertId,
    string Status,
    int ConfirmationsCount,
    int FalseCount,
    DateTime UpdatedAt);
