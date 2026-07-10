namespace Habita.API.Configuration;

// Configuración de Firebase / Google Cloud Storage. La clave privada vive en CredentialPath
// (firebase-admin.json, ignorado por git), nunca en el repo.
public class FirebaseOptions
{
    public const string SectionName = "Firebase";

    public string ProjectId { get; set; } = string.Empty;

    // Ruta al JSON de la cuenta de servicio. Las rutas relativas se resuelven desde el content root.
    public string CredentialPath { get; set; } = string.Empty;

    // Nombre del bucket de Storage sin el prefijo gs:// (ej. my-app.firebasestorage.app).
    public string StorageBucket { get; set; } = string.Empty;

    // Cuánto tiempo sigue siendo válida una URL de subida generada.
    public int UploadUrlExpiryMinutes { get; set; } = 15;

    // Resuelve CredentialPath contra el content root y falla rápido con un mensaje claro si falta
    // o está mal algo necesario para las subidas firmadas.
    public string ResolveAndValidate(string contentRootPath)
    {
        if (string.IsNullOrWhiteSpace(ProjectId))
            throw new InvalidOperationException("Firebase:ProjectId is not configured (see appsettings.Development.json).");
        if (string.IsNullOrWhiteSpace(StorageBucket))
            throw new InvalidOperationException("Firebase:StorageBucket is not configured (bucket name without the gs:// prefix).");
        if (string.IsNullOrWhiteSpace(CredentialPath))
            throw new InvalidOperationException("Firebase:CredentialPath is not configured (path to the service-account JSON).");

        var fullPath = Path.IsPathRooted(CredentialPath)
            ? CredentialPath
            : Path.Combine(contentRootPath, CredentialPath);

        if (!File.Exists(fullPath))
            throw new InvalidOperationException(
                $"Firebase credential file not found at '{fullPath}'. Place firebase-admin.json there (it is gitignored) " +
                "or fix Firebase:CredentialPath.");

        return fullPath;
    }
}
