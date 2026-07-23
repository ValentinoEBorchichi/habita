using Habita.API.Services;

namespace Habita.Tests;

public class ReputationServiceTests
{
    [Fact]
    public async Task Awards_and_penalties_use_the_section_7_values()
    {
        using var fx = new TestDb();
        var user = fx.AddUser("Vecino", reputation: 100);
        var sut = new ReputationService(fx.Db);

        await sut.AwardReportResolvedAsync(user.Id);            // +15
        await sut.AwardReportVerifiedAsync(user.Id);            // +10
        await sut.AwardValidationCastAsync(user.Id);           // +5
        await sut.PenalizeReportFalseByCommunityAsync(user.Id); // −3
        await sut.PenalizeReportFalseByAuthorityAsync(user.Id); // −5

        Assert.Equal(100 + 15 + 10 + 5 - 3 - 5, fx.ReputationOf(user.Id));
    }

    [Fact]
    public async Task Reputation_never_drops_below_zero()
    {
        using var fx = new TestDb();
        var user = fx.AddUser("Vecino", reputation: 2);
        var sut = new ReputationService(fx.Db);

        await sut.PenalizeReportFalseByAuthorityAsync(user.Id); // −5 → clamps to 0

        Assert.Equal(0, fx.ReputationOf(user.Id));
    }

    [Fact]
    public async Task Unknown_or_null_user_is_a_no_op()
    {
        using var fx = new TestDb();
        var sut = new ReputationService(fx.Db);

        // No debe lanzar excepción (los reportantes invitados no tienen fila en la base).
        await sut.AwardReportVerifiedAsync(null);
        await sut.AwardReportVerifiedAsync("does-not-exist");
    }
}
