using System.ComponentModel.DataAnnotations;

namespace Habita.API.DTOs.Auth;

/// <summary>Body for POST /auth/guest/request-code — sends a 6-digit SMS code (mocked in dev).</summary>
public record RequestPhoneCodeRequest(
    [Required, Phone, MaxLength(30)] string Phone);

/// <summary>Body for POST /auth/guest/verify — checks the code and opens a guest session.</summary>
public record VerifyPhoneCodeRequest(
    [Required, Phone, MaxLength(30)] string Phone,
    [Required, StringLength(6, MinimumLength = 6)] string Code);

/// <summary>Body for POST /auth/register/request-code — sends a 6-digit email code (real SMTP).</summary>
public record RequestEmailCodeRequest(
    [Required, EmailAddress] string Email);

/// <summary>
/// Body for POST /auth/register/verify — checks the code, then creates the Citizen account.
/// Carries the full registration data (the client held it across the verification step).
/// </summary>
public record VerifyRegistrationRequest(
    [Required, EmailAddress] string Email,
    [Required, StringLength(6, MinimumLength = 6)] string Code,
    [Required, MinLength(8)] string Password,
    [Required, MaxLength(80)] string DisplayName,
    [MaxLength(80)] string? Zone);
