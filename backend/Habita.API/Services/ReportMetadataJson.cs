using System.Text.Json;
using Habita.API.Models.Metadata;

namespace Habita.API.Services;

// Serialización de la metadata de módulo hacia/desde la columna JSONB Reports.Metadata.
// La entidad Report guarda el JSON crudo (string) para que el modelo quede genérico por
// módulo y portable entre proveedores (los tests corren sobre SQLite); acá vive el tipado
// fuerte. Cuando exista un segundo módulo, este helper resuelve el modelo por Module.Key.
public static class ReportMetadataJson
{
    private static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web);

    public static string? Serialize(FaunaReportMetadata? metadata)
        => metadata is null ? null : JsonSerializer.Serialize(metadata, Options);

    // Tolerante: un JSON inesperado (escrito a mano en la base, o de una versión vieja del
    // modelo) degrada a null en vez de tirar — la lectura de un reporte nunca falla por esto.
    public static FaunaReportMetadata? TryDeserializeFauna(string? json)
    {
        if (string.IsNullOrWhiteSpace(json))
            return null;

        try
        {
            return JsonSerializer.Deserialize<FaunaReportMetadata>(json, Options);
        }
        catch (JsonException)
        {
            return null;
        }
    }
}
