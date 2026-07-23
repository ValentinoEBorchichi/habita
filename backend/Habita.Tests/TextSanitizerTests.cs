using Habita.API.Services;

namespace Habita.Tests;

public class TextSanitizerTests
{
    private readonly TextSanitizer _sut = new();

    [Fact]
    public void Removes_script_tags_and_their_content()
    {
        var result = _sut.Clean("<script>report('xss')</script>Serpiente grande");

        Assert.DoesNotContain("<script", result);
        Assert.DoesNotContain("report(", result); // content of the removed tag is dropped too
        Assert.Equal("Serpiente grande", result);
    }

    [Fact]
    public void Strips_event_handler_attributes_and_tags()
    {
        var result = _sut.Clean("<img src=x onerror=report(1)>Foto");

        Assert.DoesNotContain("<", result);
        Assert.DoesNotContain("onerror", result);
        Assert.Contains("Foto", result);
    }

    [Fact]
    public void Removes_all_markup_leaving_plain_text_outside_tags()
    {
        var result = _sut.Clean("Perro agresivo en la vereda <script>x</script>");

        Assert.DoesNotContain("<", result);
        Assert.Contains("Perro agresivo en la vereda", result);
    }

    [Fact]
    public void Leaves_plain_text_intact_and_trims()
    {
        Assert.Equal("Av. 9 de Julio 1200", _sut.Clean("  Av. 9 de Julio 1200  "));
    }

    [Fact]
    public void Preserves_null_and_passes_empty_through()
    {
        Assert.Null(_sut.Clean(null));
        Assert.Equal("", _sut.Clean(""));
    }
}
