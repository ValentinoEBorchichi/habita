namespace Habita.API.Services;

/// <summary>Sends SMS verification codes (phone identity check for guests).</summary>
public interface ISmsSender
{
    Task SendVerificationCodeAsync(string phone, string code, CancellationToken ct = default);
}
