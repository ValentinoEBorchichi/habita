namespace Habita.API.DTOs.Notifications;

// Fila del centro de notificaciones in-app. Type viaja como string (JsonStringEnumConverter
// global en Program.cs), mismo contrato que el resto de los enums de la API.
// Bloque C: la propiedad es ReportId (JSON "reportId"), alineada con la entidad Report
// (antes AlertId/"alertId", congelada hasta este bloque). El cliente lee notification.reportId.
public record NotificationDto(
    Guid Id,
    string Type,
    Guid? ReportId,
    string Title,
    string Body,
    bool Read,
    DateTime CreatedAt);
