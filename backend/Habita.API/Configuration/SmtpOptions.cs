namespace Habita.API.Configuration;

/// <summary>
/// SMTP settings for real email (Gmail SMTP with an app password works out of the box).
/// Lives in appsettings.Development.json / User Secrets (gitignored). When not configured the
/// app falls back to <see cref="Services.MockEmailSender"/> (logs the code) so dev isn't blocked.
/// </summary>
public class SmtpOptions
{
    public const string SectionName = "Smtp";

    public string Host { get; set; } = string.Empty;
    public int Port { get; set; } = 587;
    public string User { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    /// <summary>From address; defaults to <see cref="User"/> when empty.</summary>
    public string From { get; set; } = string.Empty;

    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(Host) && !string.IsNullOrWhiteSpace(User);
}
