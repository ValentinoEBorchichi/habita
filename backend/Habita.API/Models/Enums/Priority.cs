namespace Habita.API.Models.Enums;

// Renamed from DangerLevel (Camino A): the app now covers domestic / stray /
// road animals too, so the axis is a report Priority, not a danger level.
// Values unchanged (same traffic-light: High=red, Medium=amber, Low=green).
public enum Priority
{
    Low,
    Medium,
    High
}
