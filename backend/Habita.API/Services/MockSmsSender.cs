namespace Habita.API.Services;

// Emisor de SMS de desarrollo: registra el código en logs en vez de enviar un SMS real, igual que
// MockEmailSender. Más adelante se puede reemplazar por un proveedor real sin cambiar el flujo.
public class MockSmsSender : ISmsSender
{
    private readonly ILogger<MockSmsSender> _logger;

    public MockSmsSender(ILogger<MockSmsSender> logger) => _logger = logger;

    public Task SendVerificationCodeAsync(string phone, string code, CancellationToken ct = default)
    {
        _logger.LogInformation("[DEV] SMS verification code for {Phone}: {Code}", phone, code);
        return Task.CompletedTask;
    }
}
