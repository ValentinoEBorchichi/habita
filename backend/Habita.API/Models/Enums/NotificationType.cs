namespace Habita.API.Models.Enums;

// Bloque C: valores alineados con la entidad Report (antes AlertStatusChanged/NewAlertNearby/
// AlertConfirmed/AlertResolved, congelados hasta este bloque). Se guardan como string en la
// columna Notifications.Type; la migración BloqueC_NotificationTypeRename reescribe las filas viejas.
public enum NotificationType
{
    ReportStatusChanged,
    NewReportNearby,
    ReportConfirmed,
    ReportResolved,
    ReputationChanged
}
