using Habita.API.Models.Enums;

namespace Habita.API.Services;

// Emite y verifica códigos de 6 dígitos de corta duración (teléfono/email). Los códigos se guardan
// hasheados; un código activo por (canal, destino). Aplica cooldown de reenvío, TTL y un máximo de
// intentos fallidos. Lanza AppException en errores de dominio.
public interface IVerificationService
{
    // Genera un código, lo persiste (upsert) y lo envía por el emisor del canal.
    Task RequestCodeAsync(VerificationChannel channel, string target, CancellationToken ct = default);

    // Valida el código; lo consume si es correcto. Lanza 400 si es inválido/expirado/demasiados intentos.
    Task VerifyAsync(VerificationChannel channel, string target, string code, CancellationToken ct = default);
}
