using System.Net;
using Habita.API.Configuration;
using Habita.API.Services;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace Habita.Tests;

public class GeocodingServiceTests
{
    private static GeocodingService BuildSut(string key, HttpMessageHandler handler) =>
        new(
            new HttpClient(handler),
            Options.Create(new GeocodingOptions { Key = key }),
            NullLogger<GeocodingService>.Instance);

    [Fact]
    public async Task Without_key_configured_returns_null_without_calling_google()
    {
        var handler = new ThrowingHandler(); // probaría el test si el servicio igual llamara
        var sut = BuildSut(key: "", handler);

        var result = await sut.SearchAsync("Resistencia, Chaco");

        Assert.Null(result);
    }

    [Fact]
    public async Task Blank_query_returns_null()
    {
        var sut = BuildSut(key: "fake-key", new ThrowingHandler());

        var result = await sut.SearchAsync("   ");

        Assert.Null(result);
    }

    [Fact]
    public async Task Zero_results_from_google_returns_null()
    {
        var handler = new StubHandler("""{ "results": [], "status": "ZERO_RESULTS" }""");
        var sut = BuildSut("fake-key", handler);

        var result = await sut.SearchAsync("una calle que no existe");

        Assert.Null(result);
    }

    [Fact]
    public async Task Ok_status_maps_the_first_result_coordinates()
    {
        var handler = new StubHandler(
            """
            {
              "results": [ { "geometry": { "location": { "lat": -27.45, "lng": -58.98 } } } ],
              "status": "OK"
            }
            """);
        var sut = BuildSut("fake-key", handler);

        var result = await sut.SearchAsync("Resistencia, Chaco");

        Assert.NotNull(result);
        Assert.Equal(-27.45, result!.Latitude);
        Assert.Equal(-58.98, result.Longitude);
    }

    [Fact]
    public async Task Http_failure_degrades_to_null_instead_of_throwing()
    {
        var sut = BuildSut("fake-key", new ThrowingHandler());

        var result = await sut.SearchAsync("Resistencia, Chaco");

        Assert.Null(result);
    }

    [Fact]
    public async Task Malformed_json_degrades_to_null_instead_of_throwing()
    {
        var handler = new StubHandler("not json");
        var sut = BuildSut("fake-key", handler);

        var result = await sut.SearchAsync("Resistencia, Chaco");

        Assert.Null(result);
    }

    private class StubHandler(string jsonBody) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct) =>
            Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent(jsonBody, System.Text.Encoding.UTF8, "application/json"),
            });
    }

    private class ThrowingHandler : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct) =>
            throw new HttpRequestException("network unreachable (simulado)");
    }
}
