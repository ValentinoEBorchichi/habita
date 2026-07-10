using System.Security.Cryptography;
using System.Text;
using Habita.API.Data;
using Habita.API.Infrastructure;
using Habita.API.Models;
using Habita.API.Models.Enums;
using Microsoft.EntityFrameworkCore;

namespace Habita.API.Services;

public class VerificationService : IVerificationService
{
    // Parámetros ajustables (simples como constantes).
    private static readonly TimeSpan CodeTtl = TimeSpan.FromMinutes(10);
    private static readonly TimeSpan ResendCooldown = TimeSpan.FromSeconds(60);
    private const int MaxAttempts = 5;

    private readonly AppDbContext _db;
    private readonly IEmailSender _email;
    private readonly ISmsSender _sms;

    public VerificationService(AppDbContext db, IEmailSender email, ISmsSender sms)
    {
        _db = db;
        _email = email;
        _sms = sms;
    }

    public async Task RequestCodeAsync(
        VerificationChannel channel, string target, CancellationToken ct = default)
    {
        target = Normalize(channel, target);
        var now = DateTime.UtcNow;

        var existing = await _db.VerificationCodes
            .FirstOrDefaultAsync(v => v.Channel == channel && v.Target == target, ct);

        // Cooldown de reenvío: se rechaza si recién se envió un código.
        if (existing is not null && now - existing.LastSentAtUtc < ResendCooldown)
        {
            var wait = (int)Math.Ceiling((ResendCooldown - (now - existing.LastSentAtUtc)).TotalSeconds);
            throw AppException.Conflict($"Esperá {wait} segundos antes de pedir otro código.");
        }

        var code = GenerateCode();
        var hash = Hash(code);

        if (existing is null)
        {
            _db.VerificationCodes.Add(new VerificationCode
            {
                Id = Guid.NewGuid(),
                Channel = channel,
                Target = target,
                CodeHash = hash,
                ExpiresAtUtc = now.Add(CodeTtl),
                AttemptCount = 0,
                LastSentAtUtc = now,
                CreatedAtUtc = now,
            });
        }
        else
        {
            existing.CodeHash = hash;
            existing.ExpiresAtUtc = now.Add(CodeTtl);
            existing.AttemptCount = 0;
            existing.LastSentAtUtc = now;
            existing.ConsumedAtUtc = null;
        }

        await _db.SaveChangesAsync(ct);

        // Se envía DESPUÉS de persistir para que un verify nunca se adelante al hash guardado.
        if (channel == VerificationChannel.Email)
            await _email.SendVerificationCodeAsync(target, code, ct);
        else
            await _sms.SendVerificationCodeAsync(target, code, ct);
    }

    public async Task VerifyAsync(
        VerificationChannel channel, string target, string code, CancellationToken ct = default)
    {
        target = Normalize(channel, target);

        var entry = await _db.VerificationCodes
            .FirstOrDefaultAsync(v => v.Channel == channel && v.Target == target, ct)
            ?? throw AppException.BadRequest("Pedí un código primero.");

        if (entry.ConsumedAtUtc is not null)
            throw AppException.BadRequest("Ese código ya se usó. Pedí uno nuevo.");

        if (DateTime.UtcNow > entry.ExpiresAtUtc)
            throw AppException.BadRequest("El código venció. Pedí uno nuevo.");

        if (entry.AttemptCount >= MaxAttempts)
            throw AppException.BadRequest("Demasiados intentos. Pedí un código nuevo.");

        if (entry.CodeHash != Hash(code))
        {
            entry.AttemptCount++;
            await _db.SaveChangesAsync(ct);
            throw AppException.BadRequest("El código es incorrecto.");
        }

        entry.ConsumedAtUtc = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
    }

    private static string Normalize(VerificationChannel channel, string target)
    {
        var t = target.Trim();
        // Los emails no distinguen mayúsculas; en los teléfonos se sacan espacios/guiones (se deja el +).
        return channel == VerificationChannel.Email
            ? t.ToLowerInvariant()
            : new string(t.Where(c => char.IsDigit(c) || c == '+').ToArray());
    }

    private static string GenerateCode()
        => RandomNumberGenerator.GetInt32(0, 1_000_000).ToString("D6");

    private static string Hash(string code)
        => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(code)));
}
