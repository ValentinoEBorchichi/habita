using System.Net;
using System.Net.Mail;
using Habita.API.Configuration;
using Microsoft.Extensions.Options;

namespace Habita.API.Services;

// Email real por SMTP (System.Net.Mail, sin dependencias extra). Configurado por defecto para
// Gmail SMTP con app password (smtp.gmail.com:587, STARTTLS). Se elige en DI solo cuando la
// sección "Smtp" está configurada; si no, se usa MockEmailSender.
public class SmtpEmailSender : IEmailSender
{
    private readonly SmtpOptions _options;
    private readonly ILogger<SmtpEmailSender> _logger;

    public SmtpEmailSender(IOptions<SmtpOptions> options, ILogger<SmtpEmailSender> logger)
    {
        _options = options.Value;
        _logger = logger;
    }

    public Task SendPasswordResetAsync(string email, string resetToken, CancellationToken ct = default)
        => SendAsync(email, "Restablecer tu contraseña — Habita",
            $"Usá este código/token para restablecer tu contraseña:\n\n{resetToken}", ct);

    public Task SendVerificationCodeAsync(string email, string code, CancellationToken ct = default)
        => SendAsync(email, "Tu código de verificación — Habita",
            $"Tu código de verificación es: {code}\n\nVence en 10 minutos. Si no fuiste vos, ignorá este mensaje.", ct);

    private async Task SendAsync(string to, string subject, string body, CancellationToken ct)
    {
        var fromEmail = string.IsNullOrWhiteSpace(_options.FromEmail) ? _options.Username : _options.FromEmail;
        var from = string.IsNullOrWhiteSpace(_options.FromName)
            ? new MailAddress(fromEmail)
            : new MailAddress(fromEmail, _options.FromName);
        using var message = new MailMessage { From = from, Subject = subject, Body = body };
        message.To.Add(to);
        using var client = new SmtpClient(_options.Host, _options.Port)
        {
            EnableSsl = true,
            Credentials = new NetworkCredential(_options.Username, _options.Password),
        };

        try
        {
            await client.SendMailAsync(message, ct);
        }
        catch (Exception ex)
        {
            // No se filtran detalles del SMTP al que llama; el endpoint igual devuelve 204 para no
            // revelar si un email existe. Queda en logs para los operadores.
            _logger.LogError(ex, "Falló el envío SMTP a {To} (asunto: {Subject}).", to, subject);
            throw;
        }
    }
}
