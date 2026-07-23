namespace Habita.API.DTOs.Reports;

// Fila de alerta para listas/mapa. Coincide con el ReportListItemDto del cliente: la categoría
// va aplanada (Id + Name + IconKey) y Priority/Status son strings.
public record ReportListItemDto(
    Guid Id,
    int CategoryId,
    string CategoryName,
    string CategoryIconKey,
    string Priority,
    string Status,
    double Latitude,
    double Longitude,
    string Address,
    string? Description,
    string? PhotoUrl,
    int ConfirmationsCount,
    int FalseCount,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    // Distancia al usuario que consulta, solo si se enviaron lat/lng. En metros.
    double? DistanceMeters,
    // Si el usuario actual (ciudadano) sigue esta alerta.
    bool IsFollowing,
    // Si el usuario actual reportó esta alerta.
    bool IsMine);
