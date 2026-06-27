using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;

namespace Habita.Tests;

/// <summary>
/// Boots the API for integration tests. Supplies dummy Firebase config (and a throwaway
/// credential file) so the startup fail-fast in Program.cs is satisfied without needing the
/// real firebase-admin.json. The UrlSigner is built lazily, so the dummy file is never read
/// unless a test actually requests an upload token.
/// </summary>
public class TestAppFactory : WebApplicationFactory<Program>
{
    private readonly string _dummyCredentialPath =
        Path.Combine(Path.GetTempPath(), "habita-firebase-test-credential.json");

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        File.WriteAllText(_dummyCredentialPath, "{}");

        builder.ConfigureAppConfiguration((_, config) =>
        {
            config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Firebase:ProjectId"] = "test-project",
                ["Firebase:StorageBucket"] = "test-bucket.appspot.com",
                ["Firebase:CredentialPath"] = _dummyCredentialPath,
            });
        });
    }
}
