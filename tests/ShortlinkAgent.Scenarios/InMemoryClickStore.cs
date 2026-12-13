using System.Collections.Concurrent;
using ShortlinkAgent.Clicks;

namespace ShortlinkAgent.Scenarios;

public sealed class InMemoryClickStore : IClickStore
{
    private readonly ConcurrentQueue<ClickEvent> _clicks = new();

    public Task RecordAsync(ClickEvent click, CancellationToken cancellationToken)
    {
        _clicks.Enqueue(click);
        return Task.CompletedTask;
    }

    public Task<ClickSummary> GetSummaryAsync(string code, int recentLimit, CancellationToken cancellationToken)
    {
        var times = _clicks.Where(click => click.Code == code).Select(click => click.At).OrderDescending().ToList();
        return Task.FromResult(new ClickSummary(times.Count, [.. times.Take(recentLimit)]));
    }
}
