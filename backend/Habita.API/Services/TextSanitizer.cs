using Ganss.Xss;

namespace Habita.API.Services;

// Implementación de ITextSanitizer con Ganss.Xss (HtmlSanitizer). Se configura con listas de
// permitidos vacías: se elimina todo tag/atributo, así los campos de texto libre conservan solo
// el texto plano y pierden el markup. Se prefiere neutralizar la entrada antes que guardar
// entidades codificadas. Se registra como singleton (construirlo es costoso y es thread-safe).
public sealed class TextSanitizer : ITextSanitizer
{
    private readonly HtmlSanitizer _sanitizer;

    public TextSanitizer()
    {
        _sanitizer = new HtmlSanitizer();
        // Listas vacías → se saca todo. Como son campos de texto plano, también se descarta el
        // contenido de cualquier tag removido (KeepChildNodes = false): un "<script>report(1)</script>"
        // no deja rastro en la base. El texto plano legítimo (fuera de tags) queda intacto.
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
