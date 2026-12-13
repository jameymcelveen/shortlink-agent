using ShortlinkAgent.Agent;
using ShortlinkAgent.Links;

namespace ShortlinkAgent.Evals;

/// <summary>Hands the agent the page text written in the case, so evals test the prompt and not the internet.</summary>
public sealed class CasePageFetcher(EvalCase evalCase) : IPageFetcher
{
    public Task<Result<PageSummary>> FetchAsync(Uri url, CancellationToken cancellationToken)
    {
        var text = PageText.Clean(evalCase.PageText, PageFetcher.MaxTextLength);
        var summary = new PageSummary(url, url.IdnHost, 200, evalCase.ContentType ?? "text/html", evalCase.Title, text, 0);
        return Task.FromResult(Result.Success(summary));
    }
}
