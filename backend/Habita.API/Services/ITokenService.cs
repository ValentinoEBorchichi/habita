namespace Habita.API.Services;

public interface ITokenService
{
    // Construye un access token JWT firmado con la identidad y el claim de rol dados. El phone
    // opcional (teléfono verificado en sesiones de invitado) se agrega como claim "phone".
    (string Token, DateTime ExpiresAtUtc) CreateAccessToken(
        string userId, string? email, string role, TimeSpan lifetime, string? phone = null);

    // Genera un refresh token aleatorio criptográficamente seguro y su hash SHA-256.
    (string Raw, string Hash) CreateRefreshToken();

    // Hash SHA-256 de un refresh token crudo, para buscarlo en la base.
    string HashRefreshToken(string raw);
}
