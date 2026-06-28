namespace Habita.API.Models.Enums;

public enum AlertStatus
{
    Pending,
    Verified,
    False,
    InProgress,
    Resolved,
    // Soft-delete: the reporter (Citizen or the guest who created it) or an Authority cancelled an
    // untouched Pending alert. Cancelled alerts are excluded from every read (map + all lists).
    Cancelled
}
