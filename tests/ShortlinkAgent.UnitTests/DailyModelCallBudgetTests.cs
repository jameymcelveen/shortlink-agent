using Microsoft.Extensions.Options;
using ShortlinkAgent.Agent;

namespace ShortlinkAgent.UnitTests;

public sealed class DailyModelCallBudgetTests
{
    [Fact]
    public void The_budget_runs_out_and_comes_back_the_next_UTC_day()
    {
        var time = new SettableTimeProvider { Now = new DateTimeOffset(2026, 12, 13, 23, 59, 0, TimeSpan.Zero) };
        var budget = new DailyModelCallBudget(time, Options.Create(new AgentOptions { DailyModelCallCap = 2 }));

        Assert.True(budget.TryTake());
        Assert.True(budget.TryTake());
        Assert.False(budget.TryTake());
        Assert.Equal(0, budget.RemainingToday);

        time.Now = time.Now.AddMinutes(2);

        Assert.Equal(2, budget.RemainingToday);
        Assert.True(budget.TryTake());
    }
}
