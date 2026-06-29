namespace Habita.API.DTOs.Alerts;

/// <summary>
/// Compact payload for the <c>AlertStatusChanged</c> and <c>AlertConfirmationsUpdated</c> SignalR
/// events (agt.md §12). Intentionally free of per-user fields (IsMine/HasValidated/CanDelete):
/// these go out to a whole group, so the client patches the shared fields in its TanStack Query
/// cache and refetches the detail to reconcile the per-user ones. Status is a string to match the
/// client contract ('Pending'/'Verified'/…).
/// </summary>
public record AlertRealtimeStatus(
    Guid AlertId,
    string Status,
    int ConfirmationsCount,
    int FalseCount,
    DateTime UpdatedAt);
