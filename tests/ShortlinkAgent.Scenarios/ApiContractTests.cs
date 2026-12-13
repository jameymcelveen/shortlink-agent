using System.Net;
using System.Net.Http.Json;

namespace ShortlinkAgent.Scenarios;

/// <summary>HTTP details that are too small for a Gherkin scenario.</summary>
public sealed class ApiContractTests : IDisposable
{
    private readonly ApiDriver _api = new();

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    public void Dispose() => _api.Dispose();

    [Fact]
    public async Task Asking_for_a_review_is_refused_until_reviews_exist()
    {
        var response = await _api.Client.PostAsJsonAsync("/links", new { url = "https://example.com/", review = true }, Token);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        Assert.Equal(0, _api.Links.Count);
    }

    [Fact]
    public async Task The_web_app_may_create_links_from_the_browser()
    {
        using var preflight = Preflight(ApiDriver.WebOrigin);

        var response = await _api.Client.SendAsync(preflight, Token);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(ApiDriver.WebOrigin, Assert.Single(response.Headers.GetValues("Access-Control-Allow-Origin")));
        Assert.False(response.Headers.Contains("Access-Control-Allow-Credentials"));
    }

    [Fact]
    public async Task Other_sites_may_not_call_the_API_from_the_browser()
    {
        using var preflight = Preflight("https://evil.example");

        var response = await _api.Client.SendAsync(preflight, Token);

        Assert.False(response.Headers.Contains("Access-Control-Allow-Origin"));
    }

    [Fact]
    public async Task Behind_the_proxy_each_visitor_has_their_own_rate_limit()
    {
        _api.RequestsPerMinute = 1;
        _api.ClientAddressHeader = "CF-Connecting-IP";

        var first = await StatsFromAsync("203.0.113.10");
        var second = await StatsFromAsync("203.0.113.20");
        var firstAgain = await StatsFromAsync("203.0.113.10");

        Assert.Equal(HttpStatusCode.NotFound, first);
        Assert.Equal(HttpStatusCode.NotFound, second);
        Assert.Equal(HttpStatusCode.TooManyRequests, firstAgain);
    }

    [Fact]
    public async Task Without_the_proxy_setting_the_header_is_ignored()
    {
        _api.RequestsPerMinute = 1;

        await StatsFromAsync("203.0.113.10");
        var spoofed = await StatsFromAsync("203.0.113.20");

        Assert.Equal(HttpStatusCode.TooManyRequests, spoofed);
    }

    private async Task<HttpStatusCode> StatsFromAsync(string address)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, new Uri("/links/BCDFGHJ/stats", UriKind.Relative));
        request.Headers.Add("CF-Connecting-IP", address);
        using var response = await _api.Client.SendAsync(request, Token);
        return response.StatusCode;
    }

    private static HttpRequestMessage Preflight(string origin)
    {
        var request = new HttpRequestMessage(HttpMethod.Options, new Uri("/links", UriKind.Relative));
        request.Headers.Add("Origin", origin);
        request.Headers.Add("Access-Control-Request-Method", "POST");
        request.Headers.Add("Access-Control-Request-Headers", "content-type");
        return request;
    }

    [Fact]
    public async Task Stats_for_an_unknown_code_are_not_found()
    {
        var response = await _api.Client.GetAsync(new Uri("/links/BCDFGHJ/stats", UriKind.Relative), Token);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task Health_checks_are_not_rate_limited()
    {
        _api.RequestsPerMinute = 1;

        for (var i = 0; i < 3; i++)
        {
            var response = await _api.Client.GetAsync(new Uri("/health", UriKind.Relative), Token);
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        }
    }

    [Fact]
    public async Task The_OpenAPI_document_lists_every_endpoint()
    {
        var document = await _api.Client.GetStringAsync(new Uri("/openapi/v1.json", UriKind.Relative), Token);

        Assert.Contains("\"/links\"", document, StringComparison.Ordinal);
        Assert.Contains("\"/{code}\"", document, StringComparison.Ordinal);
        Assert.Contains("\"/links/{code}/stats\"", document, StringComparison.Ordinal);
    }
}
