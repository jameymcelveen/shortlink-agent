using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using ShortlinkAgent.Agent;
using ShortlinkAgent.Clicks;
using ShortlinkAgent.Links;

namespace ShortlinkAgent.UnitTests;

public sealed class LinkServiceTests
{
    private const string _url = "https://example.com/page";

    private readonly FakeLinkStore _links = new();
    private readonly FakeClickStore _clicks = new();
    private readonly FakeReviewAgent _agent = new();
    private readonly SettableTimeProvider _time = new();

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    [Fact]
    public async Task A_taken_code_is_replaced_by_the_next_one()
    {
        _links.Saved.Add(new Link("BBBBBBB", _url, DateTimeOffset.UnixEpoch));

        var result = await Service("BBBBBBB", "CCCCCCC").CreateAsync(new CreateLinkRequest(_url), Token);

        Assert.Equal("CCCCCCC", result.Value?.Code);
        Assert.Equal(new Uri("https://sho.rt/CCCCCCC"), result.Value?.ShortUrl);
    }

    [Fact]
    public async Task It_gives_up_when_every_code_is_taken()
    {
        _links.Saved.Add(new Link("BBBBBBB", _url, DateTimeOffset.UnixEpoch));

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => Service("BBBBBBB").CreateAsync(new CreateLinkRequest(_url), Token));
    }

    [Fact]
    public async Task A_refused_url_is_not_saved()
    {
        var result = await Service("BBBBBBB").CreateAsync(new CreateLinkRequest("http://127.0.0.1/"), Token);

        Assert.False(result.IsSuccess);
        Assert.Empty(_links.Saved);
    }

    [Fact]
    public async Task Opening_a_link_records_a_click()
    {
        _links.Saved.Add(new Link("BBBBBBB", _url, DateTimeOffset.UnixEpoch));

        Assert.Equal(new OpenResult(OpenOutcome.Redirect, _url), await Service().OpenAsync("bbbbbbb", Token));
        Assert.Equal("BBBBBBB", Assert.Single(_clicks.Recorded).Code);
    }

    [Fact]
    public async Task An_unknown_code_records_nothing()
    {
        Assert.Equal(OpenOutcome.NotFound, (await Service().OpenAsync("BBBBBBB", Token)).Outcome);
        Assert.Null(await Service().GetStatsAsync("BBBBBBB", Token));
        Assert.Empty(_clicks.Recorded);
    }

    [Fact]
    public async Task A_broken_click_store_does_not_stop_the_redirect()
    {
        _links.Saved.Add(new Link("BBBBBBB", _url, DateTimeOffset.UnixEpoch));
        _clicks.OnRecord = _ => throw new HttpRequestException("down");

        Assert.Equal(OpenOutcome.Redirect, (await Service().OpenAsync("BBBBBBB", Token)).Outcome);
    }

    [Fact]
    public async Task A_slow_click_store_does_not_hold_up_the_redirect()
    {
        _links.Saved.Add(new Link("BBBBBBB", _url, DateTimeOffset.UnixEpoch));
        _clicks.OnRecord = token => Task.Delay(Timeout.Infinite, token);

        var open = await Service().OpenAsync("BBBBBBB", Token).WaitAsync(TimeSpan.FromSeconds(10), Token);
        Assert.Equal(OpenOutcome.Redirect, open.Outcome);
    }

    [Fact]
    public async Task Without_review_a_link_is_live_and_expires_in_seven_days()
    {
        var result = await Service("BBBBBBB").CreateAsync(new CreateLinkRequest(_url), Token);

        Assert.Equal(LinkStatus.Live, result.Value?.Status);
        Assert.Equal(_time.GetUtcNow().AddDays(7), result.Value?.ExpiresAt);
        Assert.Null(result.Value?.Review);
        Assert.Empty(_agent.Reviewed);
    }

    [Fact]
    public async Task An_allowed_link_goes_live_after_review()
    {
        var result = await Service("BBBBBBB").CreateAsync(new CreateLinkRequest(_url, Review: true), Token);

        Assert.Equal(LinkStatus.Live, result.Value?.Status);
        Assert.Equal(LinkStatus.Live, Assert.Single(_links.Saved).Status);
        Assert.Single(_links.Reviews);
    }

    [Theory]
    [InlineData(Verdict.Review)]
    [InlineData(Verdict.Block)]
    public async Task A_risky_link_stays_pending(Verdict verdict)
    {
        _agent.Verdict = verdict;

        var result = await Service("BBBBBBB").CreateAsync(new CreateLinkRequest(_url, Review: true), Token);

        Assert.Equal(LinkStatus.Pending, result.Value?.Status);
        Assert.Equal(LinkStatus.Pending, Assert.Single(_links.Saved).Status);
        Assert.Equal(LinkService.PendingNotice, result.Value?.Notice);
        Assert.Equal(OpenOutcome.Pending, (await Service().OpenAsync("BBBBBBB", Token)).Outcome);
        Assert.Empty(_clicks.Recorded);
    }

    [Fact]
    public async Task The_link_is_saved_as_pending_before_the_agent_runs()
    {
        LinkStatus? statusDuringReview = null;
        _agent.OnReview = code => statusDuringReview = _links.Saved.Single(link => link.Code == code).Status;

        await Service("BBBBBBB").CreateAsync(new CreateLinkRequest(_url, Review: true), Token);

        Assert.Equal(LinkStatus.Pending, statusDuringReview);
    }

    [Fact]
    public async Task The_creator_can_approve_a_pending_link_once()
    {
        _agent.Verdict = Verdict.Review;
        var created = (await Service("BBBBBBB").CreateAsync(new CreateLinkRequest(_url, Review: true), Token)).Value!;

        var first = await Service().DecideAsync(created.Code, created.CreatorToken, approve: true, Token);
        var second = await Service().DecideAsync(created.Code, created.CreatorToken, approve: false, Token);

        Assert.Equal(DecisionOutcome.Done, first.Outcome);
        Assert.Equal(LinkStatus.Live, first.Link?.Status);
        Assert.Equal(_time.GetUtcNow(), first.Link?.DecidedAt);
        Assert.Equal(DecisionOutcome.NotPending, second.Outcome);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("someone-elses-token")]
    public async Task Only_the_creator_token_can_decide(string? token)
    {
        _agent.Verdict = Verdict.Review;
        var created = (await Service("BBBBBBB").CreateAsync(new CreateLinkRequest(_url, Review: true), Token)).Value!;

        var decision = await Service().DecideAsync(created.Code, token, approve: true, Token);

        Assert.Equal(DecisionOutcome.NotYours, decision.Outcome);
        Assert.Equal(LinkStatus.Pending, Assert.Single(_links.Saved).Status);
    }

    [Fact]
    public async Task A_rejected_link_never_redirects()
    {
        _agent.Verdict = Verdict.Review;
        var created = (await Service("BBBBBBB").CreateAsync(new CreateLinkRequest(_url, Review: true), Token)).Value!;

        await Service().DecideAsync(created.Code, created.CreatorToken, approve: false, Token);

        Assert.Equal(new OpenResult(OpenOutcome.Rejected), await Service().OpenAsync(created.Code, Token));
    }

    [Fact]
    public async Task A_link_stops_redirecting_when_it_expires()
    {
        await Service("BBBBBBB").CreateAsync(new CreateLinkRequest(_url), Token);

        _time.Now = _time.GetUtcNow().AddDays(7);

        Assert.Equal(new OpenResult(OpenOutcome.Expired), await Service().OpenAsync("BBBBBBB", Token));
        Assert.Empty(_clicks.Recorded);
    }

    [Fact]
    public async Task The_daily_cap_notice_says_the_agent_is_resting()
    {
        _agent.Flags = [AgentFlags.DailyCapReached];
        _agent.Verdict = Verdict.Review;

        var result = await Service("BBBBBBB").CreateAsync(new CreateLinkRequest(_url, Review: true), Token);

        Assert.StartsWith(ReviewAgent.RestingNotice, result.Value?.Notice, StringComparison.Ordinal);
    }

    private LinkService Service(params string[] codes) => new(
        new FakeCodeGenerator(codes),
        new UrlGuard(),
        _links,
        _clicks,
        _agent,
        Options.Create(new ShortLinkOptions
        {
            PublicBaseUrl = new Uri("https://sho.rt"),
            ClickTimeout = TimeSpan.FromMilliseconds(50),
        }),
        _time,
        NullLogger<LinkService>.Instance);
}
