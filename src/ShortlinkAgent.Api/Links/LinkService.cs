using Microsoft.Extensions.Options;
using ShortlinkAgent.Agent;
using ShortlinkAgent.Clicks;

namespace ShortlinkAgent.Links;

public sealed partial class LinkService : ILinkService
{
    public const string PendingNotice = "A person must approve this link before it redirects. Its creator token approves or rejects it.";

    private const int _maxCodeAttempts = 5;

    private readonly ICodeGenerator _codes;
    private readonly IUrlGuard _guard;
    private readonly ILinkStore _links;
    private readonly IClickStore _clicks;
    private readonly IReviewAgent _agent;
    private readonly ShortLinkOptions _options;
    private readonly TimeProvider _time;
    private readonly ILogger<LinkService> _logger;

    public LinkService(
        ICodeGenerator codes,
        IUrlGuard guard,
        ILinkStore links,
        IClickStore clicks,
        IReviewAgent agent,
        IOptions<ShortLinkOptions> options,
        TimeProvider time,
        ILogger<LinkService> logger)
    {
        _codes = codes;
        _guard = guard;
        _links = links;
        _clicks = clicks;
        _agent = agent;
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

        // A reviewed link is saved as pending first, so it can never redirect before the agent has answered.
        var token = CreatorTokens.NewToken();
        var link = await AddAsync(check.Value, request.Review ? LinkStatus.Pending : LinkStatus.Live, token, cancellationToken);
        if (!request.Review)
        {
            return Result.Success(ToResult(link, token, null, null));
        }

        var review = await _agent.ReviewAsync(link.Code, check.Value, cancellationToken);
        await _links.AddReviewAsync(review, cancellationToken);
        if (review.Verdict == Verdict.Allow
            && await _links.TryChangeStatusAsync(link.Code, LinkStatus.Pending, LinkStatus.Live, null, cancellationToken))
        {
            link = link with { Status = LinkStatus.Live };
        }

        LogReviewed(link.Code, review.Verdict, review.PromptVersion, review.LatencyMs);
        var notice = link.Status == LinkStatus.Live ? null
            : review.Flags.Contains(AgentFlags.DailyCapReached) ? ReviewAgent.RestingNotice + " " + PendingNotice
            : PendingNotice;
        return Result.Success(ToResult(link, token, ReviewSummary.From(review), notice));
    }

    public async Task<OpenResult> OpenAsync(string code, CancellationToken cancellationToken)
    {
        var link = await FindAsync(code, cancellationToken);
        if (link is null)
        {
            return new OpenResult(OpenOutcome.NotFound);
        }

        if (link.IsExpiredAt(_time.GetUtcNow()))
        {
            return new OpenResult(OpenOutcome.Expired);
        }

        switch (link.Status)
        {
            case LinkStatus.Pending:
                return new OpenResult(OpenOutcome.Pending);
            case LinkStatus.Rejected:
                return new OpenResult(OpenOutcome.Rejected);
            default:
                await RecordClickAsync(link, cancellationToken);
                return new OpenResult(OpenOutcome.Redirect, link.Url);
        }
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

    public async Task<LinkDetails?> GetDetailsAsync(string code, CancellationToken cancellationToken)
    {
        var link = await FindAsync(code, cancellationToken);
        return link is null ? null : await DetailsAsync(link, cancellationToken);
    }

    public async Task<AgentReview?> GetReviewAsync(string code, CancellationToken cancellationToken)
    {
        var link = await FindAsync(code, cancellationToken);
        return link is null ? null : await _links.FindReviewAsync(link.Code, cancellationToken);
    }

    public async Task<DecisionResult> DecideAsync(string code, string? creatorToken, bool approve, CancellationToken cancellationToken)
    {
        var link = await FindAsync(code, cancellationToken);
        if (link is null)
        {
            return new DecisionResult(DecisionOutcome.NotFound);
        }

        if (!CreatorTokens.Matches(creatorToken, link.CreatorTokenHash))
        {
            LogNotYours(link.Code);
            return new DecisionResult(DecisionOutcome.NotYours);
        }

        var to = approve ? LinkStatus.Live : LinkStatus.Rejected;
        var now = _time.GetUtcNow();
        if (link.Status != LinkStatus.Pending
            || !await _links.TryChangeStatusAsync(link.Code, LinkStatus.Pending, to, now, cancellationToken))
        {
            return new DecisionResult(DecisionOutcome.NotPending);
        }

        LogDecided(link.Code, to);
        return new DecisionResult(
            DecisionOutcome.Done,
            await DetailsAsync(link with { Status = to, DecidedAt = now }, cancellationToken));
    }

    private async Task<Link> AddAsync(Uri url, LinkStatus status, string token, CancellationToken cancellationToken)
    {
        for (var attempt = 1; attempt <= _maxCodeAttempts; attempt++)
        {
            var now = _time.GetUtcNow();
            var link = new Link(_codes.Generate(), url.AbsoluteUri, now)
            {
                Status = status,
                ExpiresAt = now + _options.VisitorLinkLifetime,
                CreatorTokenHash = CreatorTokens.Hash(token),
            };
            if (await _links.TryAddAsync(link, cancellationToken))
            {
                LogCreated(link.Code, status);
                return link;
            }

            LogCollision(attempt);
        }

        throw new InvalidOperationException($"No free code found in {_maxCodeAttempts} attempts.");
    }

    private async Task<LinkDetails> DetailsAsync(Link link, CancellationToken cancellationToken)
    {
        var review = await _links.FindReviewAsync(link.Code, cancellationToken);
        return new LinkDetails(
            link.Code,
            ShortUrl(link),
            link.Url,
            link.Status,
            link.CreatedAt,
            link.ExpiresAt,
            link.DecidedAt,
            review is null ? null : ReviewSummary.From(review));
    }

    private CreateLinkResult ToResult(Link link, string token, ReviewSummary? review, string? notice) =>
        new(link.Code, ShortUrl(link), link.Status, token, link.ExpiresAt, review, notice);

    private Uri ShortUrl(Link link) => new(_options.PublicBaseUrl!, link.Code);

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

    [LoggerMessage(LogLevel.Information, "Created link {Code} as {Status}")]
    private partial void LogCreated(string code, LinkStatus status);

    [LoggerMessage(LogLevel.Information, "Agent reviewed link {Code}: {Verdict} with prompt {PromptVersion} in {LatencyMs} ms")]
    private partial void LogReviewed(string code, Verdict verdict, string promptVersion, long latencyMs);

    [LoggerMessage(LogLevel.Information, "Creator decided link {Code}: {Status}")]
    private partial void LogDecided(string code, LinkStatus status);

    [LoggerMessage(LogLevel.Warning, "A decision on link {Code} came without its creator token")]
    private partial void LogNotYours(string code);

    [LoggerMessage(LogLevel.Warning, "Code collision on attempt {Attempt}")]
    private partial void LogCollision(int attempt);

    [LoggerMessage(LogLevel.Error, "Lost a click on link {Code}")]
    private partial void LogLostClick(Exception exception, string code);
}
