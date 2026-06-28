namespace Habita.API.Services;

/// <summary>
/// Development SMS sender: logs the code instead of sending a real SMS, mirroring
/// <see cref="MockEmailSender"/>.
/// TODO(Twilio): replace with a real provider (Twilio) in a future phase — swap this DI
/// registration for a TwilioSmsSender; the verification flow stays unchanged.
/// </summary>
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
