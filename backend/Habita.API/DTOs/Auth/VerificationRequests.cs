using System.ComponentModel.DataAnnotations;

namespace Habita.API.DTOs.Auth;

// Cuerpo de POST /auth/guest/request-code — envía un código SMS de 6 dígitos (mock en dev).
public record RequestPhoneCodeRequest(
    [Required, Phone, MaxLength(30)] string Phone);

// Cuerpo de POST /auth/guest/verify — verifica el código y abre una sesión de invitado.
public record VerifyPhoneCodeRequest(
    [Required, Phone, MaxLength(30)] string Phone,
    [Required, StringLength(6, MinimumLength = 6)] string Code);

// Cuerpo de POST /auth/register/request-code — envía un código de 6 dígitos por email (SMTP real).
public record RequestEmailCodeRequest(
    [Required, EmailAddress] string Email);

// Cuerpo de POST /auth/register/verify — verifica el código y crea la cuenta de ciudadano.
// Lleva todos los datos del registro (el cliente los guardó durante el paso de verificación).
public record VerifyRegistrationRequest(
    [Required, EmailAddress] string Email,
    [Required, StringLength(6, MinimumLength = 6)] string Code,
    [Required, MinLength(8)] string Password,
    [Required, MaxLength(80)] string DisplayName,
    [MaxLength(80)] string? Zone);
