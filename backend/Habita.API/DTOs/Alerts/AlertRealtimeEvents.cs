namespace Habita.API.DTOs.Alerts;

// Payload compacto para los eventos SignalR AlertStatusChanged y AlertConfirmationsUpdated.
// A propósito sin campos por usuario (IsMine/HasValidated/CanDelete): se envían a todo un grupo,
// así el cliente parchea los campos compartidos en su caché y recarga el detalle para reconciliar
// los propios. Status es string para coincidir con el contrato del cliente.
public record AlertRealtimeStatus(
    Guid AlertId,
    string Status,
    int ConfirmationsCount,
    int FalseCount,
    DateTime UpdatedAt);
