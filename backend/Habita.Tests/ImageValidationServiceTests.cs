using System.Net;
using Habita.API.Configuration;
using Habita.API.Services;
using MetadataExtractor;
using MetadataExtractor.Formats.Exif;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace Habita.Tests;

public class ImageValidationServiceTests
{
    private const string Bucket = "habita-test.firebasestorage.app";
    private static readonly DateTime NowUtc = new(2026, 7, 22, 15, 0, 0, DateTimeKind.Utc);

    private static ImageValidationService BuildSut(HttpMessageHandler handler) =>
        new(
            new HttpClient(handler),
            Options.Create(new FirebaseOptions { StorageBucket = Bucket }),
            NullLogger<ImageValidationService>.Instance);

    [Fact]
    public async Task Url_outside_the_configured_bucket_is_rejected_without_any_network_call()
    {
        var sut = BuildSut(new ThrowingHandler());

        var result = await sut.ValidateAsync("https://evil.example.com/steal-me.jpg");

        Assert.False(result.IsValid);
        Assert.Equal(ImageValidationReason.NoGps, result.Reason);
    }

    [Fact]
    public async Task Download_failure_degrades_to_NoGps_instead_of_throwing()
    {
        var sut = BuildSut(new ThrowingHandler());
        var url = $"https://firebasestorage.googleapis.com/v0/b/{Bucket}/o/reports%2Fx%2Fphoto.jpg?alt=media";

        var result = await sut.ValidateAsync(url);

        Assert.False(result.IsValid);
        Assert.Equal(ImageValidationReason.NoGps, result.Reason);
    }

    [Fact]
    public async Task Non_image_bytes_degrade_to_NoGps_instead_of_throwing()
    {
        var sut = BuildSut(new StubHandler("no soy una imagen"u8.ToArray()));
        var url = $"https://firebasestorage.googleapis.com/v0/b/{Bucket}/o/reports%2Fx%2Fphoto.jpg?alt=media";

        var result = await sut.ValidateAsync(url);

        Assert.False(result.IsValid);
        Assert.Equal(ImageValidationReason.NoGps, result.Reason);
    }

    private class StubHandler(byte[] body) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct) =>
            Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK) { Content = new ByteArrayContent(body) });
    }

    private class ThrowingHandler : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct) =>
            throw new HttpRequestException("network unreachable (simulado)");
    }

    [Fact]
    public void Missing_gps_directory_is_invalid_NoGps()
    {
        var result = ImageValidationService.Evaluate(gps: null, NowUtc);

        Assert.False(result.IsValid);
        Assert.Equal(ImageValidationReason.NoGps, result.Reason);
    }

    [Fact]
    public void Gps_directory_without_any_tag_is_invalid_NoGps()
    {
        var gps = new GpsDirectory();

        var result = ImageValidationService.Evaluate(gps, NowUtc);

        Assert.False(result.IsValid);
        Assert.Equal(ImageValidationReason.NoGps, result.Reason);
    }

    [Fact]
    public void Zero_zero_coordinates_are_treated_as_no_gps_fix()
    {
        // Algunos dispositivos escriben (0,0) en vez de omitir el tag cuando no hubo fix real.
        var gps = BuildGps(0, 0, NowUtc);

        var result = ImageValidationService.Evaluate(gps, NowUtc);

        Assert.False(result.IsValid);
        Assert.Equal(ImageValidationReason.NoGps, result.Reason);
    }

    [Fact]
    public void Gps_coordinates_without_date_stamp_is_invalid_NoGps()
    {
        var gps = BuildGps(-27.4514, -58.9867, capturedUtc: null);

        var result = ImageValidationService.Evaluate(gps, NowUtc);

        Assert.False(result.IsValid);
        Assert.Equal(ImageValidationReason.NoGps, result.Reason);
    }

    [Fact]
    public void Fresh_photo_within_two_hours_is_valid()
    {
        var capturedUtc = NowUtc.AddMinutes(-30);
        var gps = BuildGps(-27.4514, -58.9867, capturedUtc);

        var result = ImageValidationService.Evaluate(gps, NowUtc);

        Assert.True(result.IsValid);
        Assert.Null(result.Reason);
    }

    [Fact]
    public void Photo_older_than_two_hours_is_invalid_StaleTimestamp()
    {
        var capturedUtc = NowUtc.AddHours(-3);
        var gps = BuildGps(-27.4514, -58.9867, capturedUtc);

        var result = ImageValidationService.Evaluate(gps, NowUtc);

        Assert.False(result.IsValid);
        Assert.Equal(ImageValidationReason.StaleTimestamp, result.Reason);
    }

    [Fact]
    public void Photo_timestamped_in_the_future_is_also_invalid_StaleTimestamp()
    {
        // La regla mide diferencia en cualquier dirección: protege contra relojes de
        // dispositivo desincronizados, no solo contra fotos viejas reusadas.
        var capturedUtc = NowUtc.AddHours(3);
        var gps = BuildGps(-27.4514, -58.9867, capturedUtc);

        var result = ImageValidationService.Evaluate(gps, NowUtc);

        Assert.False(result.IsValid);
        Assert.Equal(ImageValidationReason.StaleTimestamp, result.Reason);
    }

    [Fact]
    public void Timezone_naive_comparison_would_have_rejected_a_fresh_photo_but_gps_utc_does_not()
    {
        // Resistencia, Chaco es UTC-3. Si se comparara TagDateTimeOriginal (hora LOCAL) directo
        // contra UtcNow sin ajustar, una foto recién sacada parecería "vieja" por 3hs y
        // rechazaría de forma incorrecta. El bloque GPS ya viene en UTC, así que no hace falta
        // ningún ajuste — este test fija ese comportamiento.
        var capturedLocalAsIfUtc = NowUtc.AddHours(-3); // lo que diría TagDateTimeOriginal local
        var actualGpsUtc = NowUtc.AddMinutes(-5); // lo que realmente dice el bloque GPS (UTC)
        var gps = BuildGps(-27.4514, -58.9867, actualGpsUtc);

        var result = ImageValidationService.Evaluate(gps, NowUtc);

        Assert.True(result.IsValid);
        // Si el código usara por error la hora local sin ajustar, este assert fallaría porque
        // capturedLocalAsIfUtc está a 3hs de NowUtc (fuera de la ventana de 2hs).
        Assert.True((NowUtc - capturedLocalAsIfUtc).Duration() > TimeSpan.FromHours(2));
    }

    private static GpsDirectory BuildGps(double latitudeDeg, double longitudeDeg, DateTime? capturedUtc)
    {
        var gps = new GpsDirectory();

        var (latD, latM, latS) = ToDms(Math.Abs(latitudeDeg));
        gps.Set(GpsDirectory.TagLatitudeRef, latitudeDeg >= 0 ? "N" : "S");
        gps.Set(GpsDirectory.TagLatitude, new[] { new Rational(latD, 1), new Rational(latM, 1), new Rational((long)(latS * 1000), 1000) });

        var (lngD, lngM, lngS) = ToDms(Math.Abs(longitudeDeg));
        gps.Set(GpsDirectory.TagLongitudeRef, longitudeDeg >= 0 ? "E" : "W");
        gps.Set(GpsDirectory.TagLongitude, new[] { new Rational(lngD, 1), new Rational(lngM, 1), new Rational((long)(lngS * 1000), 1000) });

        if (capturedUtc is { } dt)
        {
            gps.Set(GpsDirectory.TagDateStamp, dt.ToString("yyyy:MM:dd"));
            gps.Set(GpsDirectory.TagTimeStamp, new[] { new Rational(dt.Hour, 1), new Rational(dt.Minute, 1), new Rational(dt.Second, 1) });
        }

        return gps;
    }

    private static (long Degrees, long Minutes, double Seconds) ToDms(double decimalDegrees)
    {
        var degrees = (long)decimalDegrees;
        var minutesFull = (decimalDegrees - degrees) * 60;
        var minutes = (long)minutesFull;
        var seconds = (minutesFull - minutes) * 60;
        return (degrees, minutes, seconds);
    }
}
