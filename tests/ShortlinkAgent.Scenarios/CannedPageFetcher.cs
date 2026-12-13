using ShortlinkAgent.Agent;
using ShortlinkAgent.Links;

namespace ShortlinkAgent.Scenarios;

/// <summary>Serves page text set by the scenario, so no scenario touches the network.</summary>
public sealed class CannedPageFetcher : IPageFetcher
{
    public Dictionary<string, string> Pages { get; } = new(StringComparer.Ordinal);

    public Task<Result<PageSummary>> FetchAsync(Uri url, CancellationToken cancellationToken)
    {
        var text = Pages.GetValueOrDefault(url.AbsoluteUri, "An ordinary page with ordinary text.");
        return Task.FromResult(Result.Success(new PageSummary(url, url.IdnHost, 200, "text/html", "A page", text, 0)));
    }
}
