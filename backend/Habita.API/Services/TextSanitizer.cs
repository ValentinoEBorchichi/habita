using Ganss.Xss;

namespace Habita.API.Services;

/// <summary>
/// <see cref="ITextSanitizer"/> backed by Ganss.Xss (HtmlSanitizer), the OWASP-referenced .NET
/// library. Configured with empty allow-lists: every tag/attribute is removed, so free-text
/// fields keep their plain text and lose any markup. Preferred over HtmlEncoder for storage —
/// we neutralize the input instead of persisting encoded entities (which would corrupt the
/// data and risk double-encoding on the client). The RN client renders text (never HTML),
/// so this is defense-in-depth for a future web/admin surface. Registered as a singleton
/// (constructing the sanitizer is relatively expensive and it is thread-safe for Sanitize).
/// </summary>
public sealed class TextSanitizer : ITextSanitizer
{
    private readonly HtmlSanitizer _sanitizer;

    public TextSanitizer()
    {
        _sanitizer = new HtmlSanitizer();
        // Empty allow-lists → strip everything. These are plain-text fields, so we also drop the
        // *content* of any removed tag (KeepChildNodes = false): a "<script>alert(1)</script>"
        // payload leaves no trace at all in the DB, which is exactly what §5.3 wants to demo.
        // Legit plain text (outside tags) is untouched.
        _sanitizer.AllowedTags.Clear();
        _sanitizer.AllowedAttributes.Clear();
        _sanitizer.AllowedCssProperties.Clear();
        _sanitizer.AllowedAtRules.Clear();
        _sanitizer.AllowedSchemes.Clear();
        _sanitizer.KeepChildNodes = false;
    }

    public string? Clean(string? input)
    {
        if (string.IsNullOrWhiteSpace(input))
            return input;

        return _sanitizer.Sanitize(input).Trim();
    }
}
