namespace Habita.API.DTOs.Common;

// Una página de resultados más la metadata que el cliente necesita para recorrer el resto.
// Total es el conteo completo que matchea la query (todas las páginas); la porción se calcula
// en la base con Skip/Take.
public record PagedResult<T>(
    IReadOnlyList<T> Items,
    int Total,
    int Page,
    int PageSize,
    int TotalPages);
