namespace Habita.API.Models.Enums;

// Antes se llamaba DangerLevel: la app ahora también cubre animales domésticos, callejeros y de
// ruta, así que el eje es la prioridad del reporte, no un nivel de peligro.
// Colores tipo semáforo: High=rojo, Medium=ámbar, Low=verde.
public enum Priority
{
    Low,
    Medium,
    High
}
