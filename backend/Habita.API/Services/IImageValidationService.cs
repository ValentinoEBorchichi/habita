namespace Habita.API.Services;

// Filtro antifraude previo a crear una alerta: valida GPS + frescura del EXIF de una foto ya
// subida a Firebase Storage. Es independiente de IReputationService — ese actúa después, cuando
// la comunidad/autoridad marca un reporte como falso; esto es un chequeo previo a que exista.
public interface IImageValidationService
{
    Task<ImageValidationResult> ValidateAsync(string photoUrl, CancellationToken ct = default);
}
