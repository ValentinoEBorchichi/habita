using Habita.API.Models.Enums;

namespace Habita.API.DTOs.Stats;

// Resumen numérico para la pantalla de estadísticas de autoridad (GET /api/stats/summary).
// Espejo del StatsSummaryDto del cliente. ByStatus es una foto de TODAS las alertas no canceladas
// por estado actual; el resto está acotado al Period.
public record StatsSummaryDto(
    StatsPeriod Period,
    int TotalActive,
    int Urgent,
    int ResolvedInPeriod,
    int NewInPeriod,
    StatusBreakdownDto ByStatus);

// Conteo actual de alertas no canceladas agrupadas por estado (foto, no acotada al período).
public record StatusBreakdownDto(
    int Pending,
    int Verified,
    int InProgress,
    int Resolved,
    int False);

// Punto con peso para el mapa de calor (GET /api/stats/heatmap). Espejo del HeatmapPointDto del cliente.
public record HeatmapPointDto(double Latitude, double Longitude, int Weight);

// Conteo de alertas por categoría, de cualquier módulo (GET /api/stats/by-category). Espejo del CategoryCountDto.
public record CategoryCountDto(int CategoryId, string CategoryName, string IconKey, int Count);
