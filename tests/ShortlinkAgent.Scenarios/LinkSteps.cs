using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc;
using Reqnroll;
using ShortlinkAgent.Links;

namespace ShortlinkAgent.Scenarios;

[Binding]
public sealed class LinkSteps(ApiDriver api)
{
    private readonly List<string> _codes = [];
    private readonly DateTimeOffset _startedAt = DateTimeOffset.UtcNow;
    private HttpResponseMessage? _response;

    private HttpResponseMessage Response => _response ?? throw new InvalidOperationException("No request was sent yet.");

    private string Code => Assert.Single(_codes);

    [Given("the limit is {int} requests per minute")]
    public void GivenTheLimitIs(int limit) => api.RequestsPerMinute = limit;

    [Given("a link exists for {string}")]
    [When("I create a link for {string}")]
    public async Task CreateLinkAsync(string url)
    {
        _response = await api.Client.PostAsJsonAsync("/links", new { url });
        if (_response.StatusCode == HttpStatusCode.Created)
        {
            var link = await _response.Content.ReadFromJsonAsync<CreateLinkResult>();
            Assert.NotNull(link);
            Assert.Equal($"http://localhost/{link.Code}", link.ShortUrl.ToString());
            _codes.Add(link.Code);
        }
    }

    [When("I create a link for a URL of {int} characters")]
    public Task CreateLongLinkAsync(int length) => CreateLinkAsync("https://example.com/".PadRight(length, 'a'));

    [When("I create {int} links")]
    public async Task CreateLinksAsync(int count)
    {
        for (var i = 0; i < count; i++)
        {
            await CreateLinkAsync($"https://example.com/{i}");
        }

        Assert.Equal(count, _codes.Distinct().Count());
    }

    [When("I open its short URL")]
    public async Task OpenAsync() => _response = await api.Client.GetAsync(new Uri($"/{Code}", UriKind.Relative));

    [When("I open the short URL for a code that does not exist")]
    public async Task OpenUnknownAsync() =>
        _response = await api.Client.GetAsync(new Uri("/BCDFGHJ", UriKind.Relative));

    [When("I send {int} requests")]
    public async Task SendAsync(int count)
    {
        for (var i = 0; i < count; i++)
        {
            await CreateLinkAsync("https://example.com/");
        }
    }

    [Then("I get a short code of {int} characters")]
    public void ThenCodeLength(int length) => Assert.Equal(length, Code.Length);

    [Then("the code contains only characters from the allowed alphabet")]
    public void ThenAlphabet() => Assert.All(Code, letter => Assert.Contains(letter, "BCDFGHJKLMNPQRSTVWXZ"));

    [Then("no code contains a vowel")]
    public void ThenNoVowels() => Assert.DoesNotContain(_codes, code => code.IndexOfAny([.. "AEIOUaeiou"]) >= 0);

    [Then("no code contains a blocked substring")]
    public void ThenNoBlocked() => Assert.DoesNotContain(
        _codes,
        code => CodeRules.Blocklist.Any(blocked => code.Contains(blocked, StringComparison.OrdinalIgnoreCase)));

    [Then("I am redirected to {string}")]
    public void ThenRedirected(string url)
    {
        Assert.Equal(HttpStatusCode.Found, Response.StatusCode);
        Assert.Equal(url, Response.Headers.Location?.ToString());
    }

    [Then("its click count is {int}")]
    public async Task ThenClickCountAsync(int count) => Assert.Equal(count, (await GetStatsAsync()).ClickCount);

    [Then("its recent clicks include that visit")]
    public async Task ThenRecentClicksAsync() =>
        Assert.InRange(Assert.Single((await GetStatsAsync()).RecentClicks), _startedAt, DateTimeOffset.UtcNow);

    [Then("the request is rejected with a clear error")]
    public async Task ThenRejectedAsync()
    {
        await AssertProblemAsync(HttpStatusCode.BadRequest);
        Assert.Equal(0, api.Links.Count);
    }

    [Then("I get a clear {string} error")]
    [Then("the last request is refused with a clear {string} error")]
    public Task ThenClearErrorAsync(string error) => AssertProblemAsync(error switch
    {
        "not found" => HttpStatusCode.NotFound,
        "too many requests" => HttpStatusCode.TooManyRequests,
        _ => throw new ArgumentOutOfRangeException(nameof(error), error, "Unknown error name."),
    });

    private async Task<LinkStats> GetStatsAsync()
    {
        var stats = await api.Client.GetFromJsonAsync<LinkStats>($"/links/{Code}/stats");
        Assert.NotNull(stats);
        return stats;
    }

    private async Task AssertProblemAsync(HttpStatusCode status)
    {
        Assert.Equal(status, Response.StatusCode);
        Assert.Equal("application/problem+json", Response.Content.Headers.ContentType?.MediaType);
        var problem = await Response.Content.ReadFromJsonAsync<ProblemDetails>();
        Assert.False(string.IsNullOrWhiteSpace(problem?.Detail));
    }
}
