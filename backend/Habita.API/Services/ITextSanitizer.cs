namespace Habita.API.Services;

/// <summary>
/// Neutralizes user-supplied free text before it is persisted (OWASP: stored XSS).
/// Applies to plain-text fields (descriptions, addresses, names, notes): all HTML markup
/// is stripped so a payload like <c>&lt;script&gt;…&lt;/script&gt;</c> never reaches the DB.
/// </summary>
public interface ITextSanitizer
{
    /// <summary>Strips HTML/markup and trims. Returns null for null input (patch semantics).</summary>
    string? Clean(string? input);
}
