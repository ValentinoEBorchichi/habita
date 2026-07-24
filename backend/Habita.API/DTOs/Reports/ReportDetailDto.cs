using System.Text.Json;

namespace Habita.API.DTOs.Reports;

// Alerta completa para la vista de detalle. Coincide con el ReportDetailDto del cliente, que
// agrega los datos del reportante y si el usuario ya validó. Si la alerta la creó un invitado,
// el reportante se muestra como "Vecino anónimo" con 0 de reputación.
// Metadata: campo aditivo (el cliente actual lo ignora sin romper) y genérico desde Bloque D —
// JSON crudo tal cual se guardó, sin asumir el shape de ningún módulo en particular.
public record ReportDetailDto(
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
    double? DistanceMeters,
    bool IsFollowing,
    bool IsMine,
    string ReporterId,
    string ReporterDisplayName,
    int ReporterReputation,
    bool HasValidated,
    // True si el usuario puede eliminar esta alerta: es el dueño (reportante o el invitado que la
    // creó) o es autoridad, Y además sigue Pending y sin validaciones.
    bool CanDelete,
    JsonElement? Metadata = null);
