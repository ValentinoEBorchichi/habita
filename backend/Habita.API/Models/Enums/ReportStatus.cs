namespace Habita.API.Models.Enums;

public enum ReportStatus
{
    Pending,
    Verified,
    False,
    InProgress,
    Resolved,
    // Baja lógica: el reportante o una autoridad cancelaron una alerta Pending sin actividad.
    // Las alertas canceladas se excluyen de todas las lecturas (mapa + todas las listas).
    Cancelled
}
