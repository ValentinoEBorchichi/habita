namespace Habita.API.Configuration;

/// <summary>
/// Firebase / Google Cloud Storage settings (agt.md §14). The private key itself lives
/// in <see cref="CredentialPath"/> (firebase-admin.json, gitignored) — never in the repo.
/// </summary>
public class FirebaseOptions
{
    public const string SectionName = "Firebase";

    public string ProjectId { get; set; } = string.Empty;

    /// <summary>Path to the service-account JSON. Relative paths resolve from the content root.</summary>
    public string CredentialPath { get; set; } = string.Empty;

    /// <summary>Storage bucket name without the gs:// prefix (e.g. my-app.firebasestorage.app).</summary>
    public string StorageBucket { get; set; } = string.Empty;

    /// <summary>How long a generated upload URL stays valid.</summary>
    public int UploadUrlExpiryMinutes { get; set; } = 15;

    /// <summary>
    /// Resolves <see cref="CredentialPath"/> against the content root and fails fast with a
    /// clear message if anything required for signed uploads is missing or wrong.
    /// </summary>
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
