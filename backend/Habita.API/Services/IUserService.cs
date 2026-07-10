using Habita.API.DTOs;
using Habita.API.DTOs.Users;

namespace Habita.API.Services;

// Lectura/escritura del perfil y registro del push token para el usuario actual.
public interface IUserService
{
    // Perfil actual. Los tokens anónimos obtienen un perfil sintético (sin fila en la base).
    Task<UserMeDto> MeAsync(string userId, string role, CancellationToken ct = default);

    // Actualiza el perfil actual. Lanza excepción si el usuario no tiene fila en la base.
    Task<UserMeDto> UpdateAsync(string userId, UpdateUserRequest request, CancellationToken ct = default);

    // Inserta o actualiza el push token FCM del usuario (único por token).
    Task RegisterPushTokenAsync(string userId, RegisterPushTokenRequest request, CancellationToken ct = default);
}
