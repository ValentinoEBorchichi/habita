using Habita.API.Models.Enums;

namespace Habita.API.Models;

// Código de 6 dígitos de corta duración para la verificación mínima de identidad (teléfono para
// invitados, email para registro). Una fila por (Channel, Target), que se actualiza en cada pedido.
// El código se guarda hasheado (SHA-256), nunca en texto plano, igual que RefreshToken.
public class VerificationCode
{
    public Guid Id { get; set; }

    public VerificationChannel Channel { get; set; }

    // Destino normalizado: el número de teléfono o el email.
    public string Target { get; set; } = string.Empty;

    public string CodeHash { get; set; } = string.Empty;

    public DateTime ExpiresAtUtc { get; set; }

    // Intentos fallidos sobre el código actual; se reinicia al pedir un código nuevo.
    public int AttemptCount { get; set; }

    // Última vez que se envió un código; controla el cooldown de reenvío.
    public DateTime LastSentAtUtc { get; set; }

    public DateTime CreatedAtUtc { get; set; }

    // Se setea al verificar el código para que no se pueda reutilizar.
    public DateTime? ConsumedAtUtc { get; set; }
}
