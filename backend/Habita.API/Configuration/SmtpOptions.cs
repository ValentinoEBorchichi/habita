namespace Habita.API.Configuration;

// Configuración SMTP para el email real (Gmail SMTP con app password funciona directo). Vive en
// appsettings.Development.json / User Secrets (ignorado por git). Si no está configurado, la app
// cae en MockEmailSender (registra el código) para no bloquear el desarrollo.
public class SmtpOptions
{
    public const string SectionName = "Smtp";

    public string Host { get; set; } = string.Empty;
    public int Port { get; set; } = 587;
    public string Username { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    // Dirección de origen; por defecto usa Username si está vacía.
    public string FromEmail { get; set; } = string.Empty;
    // Nombre visible del remitente, opcional (ej. "Habita").
    public string FromName { get; set; } = string.Empty;

    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(Host) && !string.IsNullOrWhiteSpace(Username);
}
