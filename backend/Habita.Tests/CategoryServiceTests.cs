using Habita.API.DTOs;
using Habita.API.Infrastructure;
using Habita.API.Models;
using Habita.API.Services;
using Microsoft.EntityFrameworkCore;

namespace Habita.Tests;

public class CategoryServiceTests
{
    private static CategoryService NewService(TestDb fx) => new(fx.Db, new TextSanitizer());

    [Fact]
    public async Task Create_persists_an_active_category()
    {
        using var fx = new TestDb();
        var sut = NewService(fx);

        var dto = await sut.CreateAsync(new CreateCategoryRequest("Puma", "puma", "cat", 50, Module.FaunaId));

        Assert.True(dto.IsActive);
        Assert.Equal("puma", dto.Slug);
        Assert.Equal(Module.FaunaId, dto.ModuleId);
        Assert.True(await fx.Db.Categories.AnyAsync(c => c.Slug == "puma" && c.IsActive));
    }

    [Fact]
    public async Task Create_with_a_duplicate_slug_returns_409_not_500()
    {
        using var fx = new TestDb();
        var sut = NewService(fx);
        await sut.CreateAsync(new CreateCategoryRequest("Puma", "puma", "cat", 50, Module.FaunaId));

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            sut.CreateAsync(new CreateCategoryRequest("Otro Puma", "puma", "cat", 51, Module.FaunaId)));
        Assert.Equal(409, ex.StatusCode);
    }

    [Fact]
    public async Task Create_strips_html_from_the_name()
    {
        using var fx = new TestDb();
        var sut = NewService(fx);

        var dto = await sut.CreateAsync(
            new CreateCategoryRequest("<script>x</script>Puma", "puma", "cat", 50, Module.FaunaId));

        Assert.DoesNotContain("<", dto.Name);
        Assert.Contains("Puma", dto.Name);
    }

    [Fact]
    public async Task Update_changes_fields_but_keeps_the_slug_immutable()
    {
        using var fx = new TestDb();
        var sut = NewService(fx);
        var created = await sut.CreateAsync(new CreateCategoryRequest("Puma", "puma", "cat", 50, Module.FaunaId));

        var updated = await sut.UpdateAsync(
            created.Id, new UpdateCategoryRequest("Puma concolor", "paw-print", 60, IsActive: false));

        Assert.Equal("Puma concolor", updated.Name);
        Assert.Equal("paw-print", updated.IconKey);
        Assert.Equal(60, updated.DisplayOrder);
        Assert.False(updated.IsActive);
        Assert.Equal("puma", updated.Slug); // slug never changes
    }

    [Fact]
    public async Task Deactivate_is_a_logical_delete_hidden_from_the_public_list_but_kept_for_admin()
    {
        using var fx = new TestDb();
        var sut = NewService(fx);
        var created = await sut.CreateAsync(new CreateCategoryRequest("Puma", "puma", "cat", 50, Module.FaunaId));

        await sut.DeactivateAsync(created.Id);

        Assert.DoesNotContain(await sut.GetActiveAsync(), c => c.Id == created.Id);
        Assert.Contains(await sut.GetAllAsync(), c => c.Id == created.Id && !c.IsActive);
    }

    [Fact]
    public async Task Update_of_a_missing_category_returns_404()
    {
        using var fx = new TestDb();
        var sut = NewService(fx);

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            sut.UpdateAsync(999999, new UpdateCategoryRequest("X", "cat", 1, IsActive: true)));
        Assert.Equal(404, ex.StatusCode);
    }

    // Bloque D: antes CreateAsync hardcodeaba ModuleId = Module.FaunaId sin importar el pedido.
    [Fact]
    public async Task Create_respects_the_requested_module_instead_of_hardcoding_fauna()
    {
        using var fx = new TestDb();
        var sut = NewService(fx);

        var dto = await sut.CreateAsync(new CreateCategoryRequest("Bache angosto", "bache-angosto", "cone", 15, Module.BachesId));

        Assert.Equal(Module.BachesId, dto.ModuleId);
        Assert.Equal(Module.BachesId, (await fx.Db.Categories.SingleAsync(c => c.Id == dto.Id)).ModuleId);
    }

    [Fact]
    public async Task Create_with_a_nonexistent_module_returns_400_not_500()
    {
        using var fx = new TestDb();
        var sut = NewService(fx);

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            sut.CreateAsync(new CreateCategoryRequest("X", "x-slug", "cat", 1, ModuleId: 999999)));
        Assert.Equal(400, ex.StatusCode);
    }
}
