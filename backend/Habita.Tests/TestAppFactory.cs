using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;

namespace Habita.Tests;

// Levanta la API para los tests de integración. Provee una config de Firebase de mentira (y un
// archivo de credencial descartable) para satisfacer la validación de arranque de Program.cs sin
// necesitar el firebase-admin.json real. El UrlSigner se construye de forma perezosa, así que el
// archivo falso nunca se lee salvo que un test pida un token de subida.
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
