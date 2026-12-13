using ShortlinkAgent.Clicks;

namespace ShortlinkAgent.UnitTests;

public sealed class FakeClickStore : IClickStore
{
    public List<ClickEvent> Recorded { get; } = [];

    public Func<CancellationToken, Task> OnRecord { get; set; } = _ => Task.CompletedTask;

    public async Task RecordAsync(ClickEvent click, CancellationToken cancellationToken)
    {
        await OnRecord(cancellationToken);
        Recorded.Add(click);
    }

    public Task<ClickSummary> GetSummaryAsync(string code, int recentLimit, CancellationToken cancellationToken) =>
        Task.FromResult(new ClickSummary(Recorded.Count, [.. Recorded.Select(click => click.At)]));
}
