using Microsoft.Extensions.Options;
using ShortlinkAgent.Clicks;

namespace ShortlinkAgent.Links;

public sealed partial class LinkService : ILinkService
{
    private const int _maxCodeAttempts = 5;

    private readonly ICodeGenerator _codes;
    private readonly IUrlGuard _guard;
    private readonly ILinkStore _links;
    private readonly IClickStore _clicks;
    private readonly ShortLinkOptions _options;
    private readonly TimeProvider _time;
    private readonly ILogger<LinkService> _logger;

    public LinkService(
        ICodeGenerator codes,
        IUrlGuard guard,
        ILinkStore links,
        IClickStore clicks,
        IOptions<ShortLinkOptions> options,
        TimeProvider time,
        ILogger<LinkService> logger)
    {
        _codes = codes;
        _guard = guard;
        _links = links;
        _clicks = clicks;
        _options = options.Value;
        _time = time;
        _logger = logger;
    }

    public async Task<Result<CreateLinkResult>> CreateAsync(CreateLinkRequest request, CancellationToken cancellationToken)
    {
        var check = _guard.Check(request.Url);
        if (!check.IsSuccess)
        {
            return Result.Failure<CreateLinkResult>(check.Error);
        }

        for (var attempt = 1; attempt <= _maxCodeAttempts; attempt++)
        {
            var link = new Link(_codes.Generate(), check.Value.AbsoluteUri, _time.GetUtcNow());
            if (await _links.TryAddAsync(link, cancellationToken))
            {
                LogCreated(link.Code);
                return Result.Success(new CreateLinkResult(link.Code, new Uri(_options.PublicBaseUrl!, link.Code)));
            }

            LogCollision(attempt);
        }

        throw new InvalidOperationException($"No free code found in {_maxCodeAttempts} attempts.");
    }

    public async Task<string?> OpenAsync(string code, CancellationToken cancellationToken)
    {
        var link = await FindAsync(code, cancellationToken);
        if (link is null)
        {
            return null;
        }

        await RecordClickAsync(link, cancellationToken);
        return link.Url;
    }

    public async Task<LinkStats?> GetStatsAsync(string code, CancellationToken cancellationToken)
    {
        var link = await FindAsync(code, cancellationToken);
        if (link is null)
        {
            return null;
        }

        var clicks = await _clicks.GetSummaryAsync(link.Code, _options.RecentClicks, cancellationToken);
        return new LinkStats(link.Code, clicks.Count, clicks.Recent);
    }

    private async Task<Link?> FindAsync(string code, CancellationToken cancellationToken) =>
        code.Length == CodeRules.Length
            ? await _links.FindAsync(code.ToUpperInvariant(), cancellationToken)
            : null;

    // A visitor should reach the page even when the click cannot be counted.
    private async Task RecordClickAsync(Link link, CancellationToken cancellationToken)
    {
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        timeout.CancelAfter(_options.ClickTimeout);
        try
        {
            var click = new ClickEvent(Guid.NewGuid().ToString("N"), link.Code, _time.GetUtcNow());
            await _clicks.RecordAsync(click, timeout.Token);
        }
        catch (Exception exception) when (!cancellationToken.IsCancellationRequested)
        {
            LogLostClick(exception, link.Code);
        }
    }

    [LoggerMessage(LogLevel.Information, "Created link {Code}")]
    private partial void LogCreated(string code);

    [LoggerMessage(LogLevel.Warning, "Code collision on attempt {Attempt}")]
    private partial void LogCollision(int attempt);

    [LoggerMessage(LogLevel.Error, "Lost a click on link {Code}")]
    private partial void LogLostClick(Exception exception, string code);
}
