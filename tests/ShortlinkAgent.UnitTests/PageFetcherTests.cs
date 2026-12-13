using System.Net;
using System.Text;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using ShortlinkAgent.Agent;
using ShortlinkAgent.Links;

namespace ShortlinkAgent.UnitTests;

public sealed class PageFetcherTests
{
    private static CancellationToken Token => TestContext.Current.CancellationToken;

    [Fact]
    public async Task A_page_is_summarized()
    {
        var handler = new StubHandler(_ => Html("<title>Docs</title><p>Run the first command.</p>"));

        var result = await Fetcher(handler).FetchAsync(new Uri("https://example.com/docs"), Token);

        Assert.True(result.IsSuccess);
        Assert.Equal("Docs", result.Value.Title);
        Assert.Equal("Run the first command.", result.Value.Text);
        Assert.Equal("example.com", result.Value.Host);
    }

    [Theory]
    [InlineData("http://169.254.169.254/latest/meta-data")]
    [InlineData("http://localhost:8080/admin")]
    [InlineData("http://10.0.0.5/")]
    public async Task A_redirect_to_a_private_address_is_refused_before_it_is_followed(string target)
    {
        var handler = new StubHandler(_ => Redirect(target));

        var result = await Fetcher(handler).FetchAsync(new Uri("https://example.com/go"), Token);

        Assert.False(result.IsSuccess);
        Assert.StartsWith(PageFetcher.RefusedPrefix, result.Error, StringComparison.Ordinal);
        Assert.Single(handler.Requested);
    }

    [Fact]
    public async Task Redirects_stop_after_the_limit()
    {
        var handler = new StubHandler(request => Redirect(request.RequestUri + "x"));

        var result = await Fetcher(handler).FetchAsync(new Uri("https://example.com/a"), Token);

        Assert.False(result.IsSuccess);
        Assert.Equal(4, handler.Requested.Count);
    }

    [Fact]
    public async Task Only_the_first_part_of_a_big_page_is_read()
    {
        var handler = new StubHandler(_ => Html("<p>" + new string('a', 100_000) + "</p>"));

        var result = await Fetcher(handler, maxBytes: 2048).FetchAsync(new Uri("https://example.com/big"), Token);

        Assert.True(result.IsSuccess);
        Assert.Equal(PageFetcher.MaxTextLength, result.Value.Text.Length);
    }

    [Fact]
    public async Task A_file_download_is_reported_without_its_contents()
    {
        var handler = new StubHandler(_ => new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new ByteArrayContent([1, 2, 3]) { Headers = { ContentType = new("application/octet-stream") } },
        });

        var result = await Fetcher(handler).FetchAsync(new Uri("https://example.com/setup.exe"), Token);

        Assert.True(result.IsSuccess);
        Assert.Equal("application/octet-stream", result.Value.ContentType);
        Assert.Empty(result.Value.Text);
    }

    [Fact]
    public async Task A_host_name_that_resolves_to_a_private_address_is_refused_at_connect()
    {
        using var handler = SafeHttpHandler.Create(new FakeHostResolver("10.0.0.5"), TimeSpan.FromSeconds(1));

        var result = await Fetcher(handler).FetchAsync(new Uri("http://looks-public.example/"), Token);

        Assert.False(result.IsSuccess);
        Assert.StartsWith(PageFetcher.RefusedPrefix, result.Error, StringComparison.Ordinal);
    }

    [Fact]
    public async Task One_private_address_among_public_ones_is_enough_to_refuse()
    {
        using var handler = SafeHttpHandler.Create(new FakeHostResolver("93.184.215.14", "::ffff:127.0.0.1"), TimeSpan.FromSeconds(1));

        var result = await Fetcher(handler).FetchAsync(new Uri("http://rebind.example/"), Token);

        Assert.StartsWith(PageFetcher.RefusedPrefix, result.Error, StringComparison.Ordinal);
    }

    [Fact]
    public async Task The_guard_refuses_a_private_address_before_any_request()
    {
        var handler = new StubHandler(_ => Html("never"));

        var result = await Fetcher(handler).FetchAsync(new Uri("http://169.254.169.254/"), Token);

        Assert.StartsWith(PageFetcher.RefusedPrefix, result.Error, StringComparison.Ordinal);
        Assert.Empty(handler.Requested);
    }

    private static PageFetcher Fetcher(HttpMessageHandler handler, int maxBytes = 256 * 1024) => new(
        handler,
        new UrlGuard(),
        Options.Create(new AgentOptions { FetchMaxBytes = maxBytes }),
        NullLogger<PageFetcher>.Instance);

    private static HttpResponseMessage Html(string html) => new(HttpStatusCode.OK)
    {
        Content = new StringContent(html, Encoding.UTF8, "text/html"),
    };

    private static HttpResponseMessage Redirect(string location) => new(HttpStatusCode.Found)
    {
        Headers = { Location = new Uri(location) },
    };
}
