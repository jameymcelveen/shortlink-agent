using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using ShortlinkAgent.Clicks;
using ShortlinkAgent.Links;

namespace ShortlinkAgent.IntegrationTests;

public sealed class StorageTests(LiveApi api) : IClassFixture<LiveApi>
{
    private static readonly DateTimeOffset _start = new(2026, 1, 1, 0, 0, 0, TimeSpan.Zero);

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    [Fact]
    public async Task A_taken_code_is_refused_and_the_first_link_is_kept()
    {
        await using var scope = api.Factory.Services.CreateAsyncScope();
        var links = scope.ServiceProvider.GetRequiredService<ILinkStore>();
        var first = new Link("BCDFGHJ", "https://example.com/first", _start);

        Assert.True(await links.TryAddAsync(first, Token));
        Assert.False(await links.TryAddAsync(first with { Url = "https://example.com/second" }, Token));
        Assert.True(await links.TryAddAsync(first with { Code = "BCDFGHK" }, Token));

        Assert.Equal(first, await links.FindAsync("BCDFGHJ", Token));
    }

    [Fact]
    public async Task Only_one_of_many_simultaneous_requests_gets_a_code()
    {
        var services = api.Factory.Services;
        var results = await Task.WhenAll(Enumerable.Range(0, 10).Select(async i =>
        {
            await using var scope = services.CreateAsyncScope();
            var links = scope.ServiceProvider.GetRequiredService<ILinkStore>();
            return await links.TryAddAsync(new Link("CCCCCCC", $"https://example.com/{i}", _start), Token);
        }));

        Assert.Single(results, added => added);
    }

    [Fact]
    public async Task Click_summary_has_the_full_count_and_the_newest_clicks_of_one_link()
    {
        var clicks = api.Factory.Services.GetRequiredService<IClickStore>();
        for (var i = 0; i < 12; i++)
        {
            // Uneven fractions of a second, to prove that newest first holds for any timestamp.
            await clicks.RecordAsync(new ClickEvent(Guid.NewGuid().ToString("N"), "DDDDDDD", TimeOf(i)), Token);
        }

        await clicks.RecordAsync(new ClickEvent(Guid.NewGuid().ToString("N"), "FFFFFFF", _start.AddYears(1)), Token);

        var summary = await clicks.GetSummaryAsync("DDDDDDD", 10, Token);

        Assert.Equal(12, summary.Count);
        Assert.Equal(Enumerable.Range(2, 10).Reverse().Select(TimeOf), summary.Recent);

        static DateTimeOffset TimeOf(int i) => _start.AddMilliseconds(i * 125);
    }

    [Fact]
    public async Task A_link_works_from_creation_to_stats()
    {
        using var client = api.Factory.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });

        var created = await client.PostAsJsonAsync("/links", new { url = "https://example.com/page" }, Token);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var link = await created.Content.ReadFromJsonAsync<CreateLinkResult>(Token);
        Assert.NotNull(link);

        var opened = await client.GetAsync(new Uri($"/{link.Code}", UriKind.Relative), Token);
        Assert.Equal(HttpStatusCode.Found, opened.StatusCode);
        Assert.Equal(new Uri("https://example.com/page"), opened.Headers.Location);

        var stats = await client.GetFromJsonAsync<LinkStats>($"/links/{link.Code}/stats", Token);
        Assert.Equal(1, stats?.ClickCount);
        Assert.Equal("Healthy", await client.GetStringAsync(new Uri("/health", UriKind.Relative), Token));
    }
}
