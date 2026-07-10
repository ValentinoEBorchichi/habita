namespace Habita.API.Services;

// Neutraliza el texto libre del usuario antes de guardarlo (XSS almacenado). Aplica a los campos
// de texto plano (descripciones, direcciones, nombres, notas): se quita todo el HTML para que un
// payload como <script>…</script> nunca llegue a la base.
public interface ITextSanitizer
{
    // Quita HTML/markup y recorta. Devuelve null si la entrada es null.
    string? Clean(string? input);
}
