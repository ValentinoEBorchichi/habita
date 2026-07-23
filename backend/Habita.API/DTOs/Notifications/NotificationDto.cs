namespace Habita.API.DTOs.Notifications;

// Fila del centro de notificaciones in-app. Type viaja como string (JsonStringEnumConverter
// global en Program.cs), mismo contrato que el resto de los enums de la API.
public record NotificationDto(
    Guid Id,
    string Type,
    Guid? AlertId,
    string Title,
    string Body,
    bool Read,
    DateTime CreatedAt);
