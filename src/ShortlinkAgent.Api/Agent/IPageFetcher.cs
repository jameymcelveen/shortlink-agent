using ShortlinkAgent.Links;

namespace ShortlinkAgent.Agent;

/// <summary>The agent's one tool: fetch_page_summary. Every request goes through the SSRF guard.</summary>
public interface IPageFetcher
{
    Task<Result<PageSummary>> FetchAsync(Uri url, CancellationToken cancellationToken);
}
