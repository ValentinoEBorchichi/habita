using System.Text.Json;

namespace Habita.API.Services;

// Lectura de la columna JSONB Reports.Metadata. El servidor guarda el JSON crudo tal cual lo
// manda el cliente (ver CreateReportRequest.Metadata) y lo devuelve tal cual (ver
// ReportDetailDto.Metadata) — no conoce ni le importa a qué módulo pertenece; el shape de cada
// módulo vive documentado en Models/Metadata/*ReportMetadata para quien necesite tipado fuerte
// (hoy nadie internamente).
public static class ReportMetadataJson
{
    // Tolerante: un JSON inesperado (escrito a mano en la base, o de una versión vieja del
    // modelo) degrada a null en vez de tirar — la lectura de un reporte nunca falla por esto.
    public static JsonElement? Parse(string? json)
    {
        if (string.IsNullOrWhiteSpace(json))
            return null;

        try
        {
            using var doc = JsonDocument.Parse(json);
            return doc.RootElement.Clone(); // Clone: sobrevive a que se dispose el JsonDocument.
        }
        catch (JsonException)
        {
            return null;
        }
    }
}
