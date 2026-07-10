using Habita.API.Infrastructure;
using Habita.API.Models.Enums;
using Habita.API.Services;
using Microsoft.EntityFrameworkCore;

namespace Habita.Tests;

public class VerificationServiceTests
{
    // Emisores que capturan: el servicio les pasa el código en texto plano para que los tests lo lean.
    private sealed class CapturingSms : ISmsSender
    {
        public string? LastCode;
        public Task SendVerificationCodeAsync(string phone, string code, CancellationToken ct = default)
        {
            LastCode = code;
            return Task.CompletedTask;
        }
    }

    private sealed class CapturingEmail : IEmailSender
    {
        public string? LastCode;
        public Task SendPasswordResetAsync(string email, string token, CancellationToken ct = default)
            => Task.CompletedTask;
        public Task SendVerificationCodeAsync(string email, string code, CancellationToken ct = default)
        {
            LastCode = code;
            return Task.CompletedTask;
        }
    }

    private static (VerificationService Sut, CapturingSms Sms, CapturingEmail Email) NewService(TestDb fx)
    {
        var sms = new CapturingSms();
        var email = new CapturingEmail();
        return (new VerificationService(fx.Db, email, sms), sms, email);
    }

    [Fact]
    public async Task Request_then_verify_with_the_sent_code_succeeds()
    {
        using var fx = new TestDb();
        var (sut, sms, _) = NewService(fx);

        await sut.RequestCodeAsync(VerificationChannel.Phone, "+5493620000000");
        Assert.NotNull(sms.LastCode);
        Assert.Matches("^[0-9]{6}$", sms.LastCode!);

        // No lanza excepción → verificado OK.
        await sut.VerifyAsync(VerificationChannel.Phone, "+5493620000000", sms.LastCode!);
    }

    [Fact]
    public async Task Phone_is_normalized_so_formatting_differences_still_match()
    {
        using var fx = new TestDb();
        var (sut, sms, _) = NewService(fx);

        await sut.RequestCodeAsync(VerificationChannel.Phone, "+54 9 362 000-0000");
        await sut.VerifyAsync(VerificationChannel.Phone, "+5493620000000", sms.LastCode!);
    }

    [Fact]
    public async Task Wrong_code_throws_400()
    {
        using var fx = new TestDb();
        var (sut, _, _) = NewService(fx);
        await sut.RequestCodeAsync(VerificationChannel.Email, "ana@mail.com");

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            sut.VerifyAsync(VerificationChannel.Email, "ana@mail.com", "000000"));
        Assert.Equal(400, ex.StatusCode);
    }

    [Fact]
    public async Task A_code_cannot_be_reused()
    {
        using var fx = new TestDb();
        var (sut, sms, _) = NewService(fx);
        await sut.RequestCodeAsync(VerificationChannel.Phone, "+5491100000000");
        await sut.VerifyAsync(VerificationChannel.Phone, "+5491100000000", sms.LastCode!);

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            sut.VerifyAsync(VerificationChannel.Phone, "+5491100000000", sms.LastCode!));
        Assert.Equal(400, ex.StatusCode);
    }

    [Fact]
    public async Task Resending_within_the_cooldown_throws_409()
    {
        using var fx = new TestDb();
        var (sut, _, _) = NewService(fx);
        await sut.RequestCodeAsync(VerificationChannel.Email, "bob@mail.com");

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            sut.RequestCodeAsync(VerificationChannel.Email, "bob@mail.com"));
        Assert.Equal(409, ex.StatusCode);
    }

    [Fact]
    public async Task Expired_code_throws_400()
    {
        using var fx = new TestDb();
        var (sut, sms, _) = NewService(fx);
        await sut.RequestCodeAsync(VerificationChannel.Phone, "+5493624444444");

        // Se fuerza el vencimiento en el pasado.
        var row = await fx.Db.VerificationCodes.SingleAsync();
        row.ExpiresAtUtc = DateTime.UtcNow.AddMinutes(-1);
        await fx.Db.SaveChangesAsync();

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            sut.VerifyAsync(VerificationChannel.Phone, "+5493624444444", sms.LastCode!));
        Assert.Equal(400, ex.StatusCode);
    }

    [Fact]
    public async Task Too_many_wrong_attempts_locks_the_code()
    {
        using var fx = new TestDb();
        var (sut, sms, _) = NewService(fx);
        await sut.RequestCodeAsync(VerificationChannel.Phone, "+5493625555555");

        for (var i = 0; i < 5; i++)
            await Assert.ThrowsAsync<AppException>(() =>
                sut.VerifyAsync(VerificationChannel.Phone, "+5493625555555", "111111"));

        // Ahora incluso el código correcto se rechaza (hay que pedir uno nuevo).
        var ex = await Assert.ThrowsAsync<AppException>(() =>
            sut.VerifyAsync(VerificationChannel.Phone, "+5493625555555", sms.LastCode!));
        Assert.Equal(400, ex.StatusCode);
    }
}
