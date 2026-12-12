using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using ShortlinkAgent.Clicks;
using ShortlinkAgent.Links;

namespace ShortlinkAgent.UnitTests;

public sealed class LinkServiceTests
{
    private const string _url = "https://example.com/page";

    private readonly FakeLinkStore _links = new();
    private readonly FakeClickStore _clicks = new();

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

        Assert.Equal(_url, await Service().OpenAsync("bbbbbbb", Token));
        Assert.Equal("BBBBBBB", Assert.Single(_clicks.Recorded).Code);
    }

    [Fact]
    public async Task An_unknown_code_records_nothing()
    {
        Assert.Null(await Service().OpenAsync("BBBBBBB", Token));
        Assert.Null(await Service().GetStatsAsync("BBBBBBB", Token));
        Assert.Empty(_clicks.Recorded);
    }

    [Fact]
    public async Task A_broken_click_store_does_not_stop_the_redirect()
    {
        _links.Saved.Add(new Link("BBBBBBB", _url, DateTimeOffset.UnixEpoch));
        _clicks.OnRecord = _ => throw new HttpRequestException("down");

        Assert.Equal(_url, await Service().OpenAsync("BBBBBBB", Token));
    }

    [Fact]
    public async Task A_slow_click_store_does_not_hold_up_the_redirect()
    {
        _links.Saved.Add(new Link("BBBBBBB", _url, DateTimeOffset.UnixEpoch));
        _clicks.OnRecord = token => Task.Delay(Timeout.Infinite, token);

        Assert.Equal(_url, await Service().OpenAsync("BBBBBBB", Token).WaitAsync(TimeSpan.FromSeconds(10), Token));
    }

    private LinkService Service(params string[] codes) => new(
        new FakeCodeGenerator(codes),
        new UrlGuard(),
        _links,
        _clicks,
        Options.Create(new ShortLinkOptions
        {
            PublicBaseUrl = new Uri("https://sho.rt"),
            ClickTimeout = TimeSpan.FromMilliseconds(50),
        }),
        TimeProvider.System,
        NullLogger<LinkService>.Instance);
}
