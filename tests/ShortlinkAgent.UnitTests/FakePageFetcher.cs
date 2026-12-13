using ShortlinkAgent.Agent;
using ShortlinkAgent.Links;

namespace ShortlinkAgent.UnitTests;

public sealed class FakePageFetcher : IPageFetcher
{
    public string Title { get; set; } = "Docs";

    public string Text { get; set; } = "Install the tool and run the first command.";

    public string? Error { get; set; }

    public List<Uri> Fetched { get; } = [];

    public Task<Result<PageSummary>> FetchAsync(Uri url, CancellationToken cancellationToken)
    {
        Fetched.Add(url);
        return Task.FromResult(Error is null
            ? Result.Success(new PageSummary(url, url.IdnHost, 200, "text/html", Title, Text, 0))
            : Result.Failure<PageSummary>(Error));
    }
}
