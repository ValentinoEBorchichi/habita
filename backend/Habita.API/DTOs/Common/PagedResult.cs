namespace Habita.API.DTOs.Common;

/// <summary>
/// A single page of results plus the metadata a client needs to page through the rest.
/// <see cref="Total"/> is the full count matching the query (across all pages); the slice
/// is computed in the database with Skip/Take.
/// </summary>
public record PagedResult<T>(
    IReadOnlyList<T> Items,
    int Total,
    int Page,
    int PageSize,
    int TotalPages);
