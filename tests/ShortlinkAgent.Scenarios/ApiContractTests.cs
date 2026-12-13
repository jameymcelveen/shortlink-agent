using System.Net;
using System.Net.Http.Json;
using ShortlinkAgent.Agent;
using ShortlinkAgent.Links;

namespace ShortlinkAgent.Scenarios;

/// <summary>HTTP details that are too small for a Gherkin scenario.</summary>
public sealed class ApiContractTests : IDisposable
{
    private readonly ApiDriver _api = new();

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    public void Dispose() => _api.Dispose();

    [Fact]
    public async Task A_misspelled_review_field_is_refused_rather_than_ignored()
    {
        var response = await _api.Client.PostAsJsonAsync("/links", new { url = "https://example.com/", reveiw = true }, Token);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        Assert.Equal(0, _api.Links.Count);
    }

    [Fact]
    public async Task The_creator_token_is_shown_once_and_only_its_hash_is_stored()
    {
        var response = await _api.Client.PostAsJsonAsync("/links", new { url = "https://example.com/" }, Token);
        var created = await response.Content.ReadFromJsonAsync<CreateLinkResult>(Token);

        Assert.NotNull(created);
        Assert.False(string.IsNullOrWhiteSpace(created.CreatorToken));
        var stored = await _api.Links.FindAsync(created.Code, Token);
        Assert.NotNull(stored);
        Assert.NotEqual(created.CreatorToken, stored.CreatorTokenHash);
        Assert.Equal(CreatorTokens.Hash(created.CreatorToken), stored.CreatorTokenHash);
    }

    [Fact]
    public async Task The_review_trace_lists_each_step_with_tokens_and_prompt_version()
    {
        var response = await _api.Client.PostAsJsonAsync("/links", new { url = "https://example.com/docs", review = true }, Token);
        var created = await response.Content.ReadFromJsonAsync<CreateLinkResult>(Token);

        var review = await _api.Client.GetFromJsonAsync<AgentReview>($"/links/{created!.Code}/review", Token);

        Assert.NotNull(review);
        Assert.Equal(ReviewPrompt.Version, review.PromptVersion);
        Assert.Equal(Verdict.Allow, review.Verdict);
        Assert.Equal(["model", "tool", "model", "verdict"], review.Steps.Select(step => step.Kind));
        Assert.Equal(200, review.InputTokens);
    }

    [Fact]
    public async Task Approving_without_the_creator_token_is_forbidden()
    {
        _api.Model.Verdicts["https://example.test/login"] = Verdict.Review;
        var response = await _api.Client.PostAsJsonAsync("/links", new { url = "https://example.test/login", review = true }, Token);
        var created = await response.Content.ReadFromJsonAsync<CreateLinkResult>(Token);

        var approve = await _api.Client.PostAsync(new Uri($"/links/{created!.Code}/approve", UriKind.Relative), null, Token);

        Assert.Equal(HttpStatusCode.Forbidden, approve.StatusCode);
        Assert.Equal("application/problem+json", approve.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task The_browser_may_send_the_creator_token()
    {
        using var preflight = Preflight(ApiDriver.WebOrigin);
        preflight.Headers.Remove("Access-Control-Request-Headers");
        preflight.Headers.Add("Access-Control-Request-Headers", "content-type,x-creator-token");

        var response = await _api.Client.SendAsync(preflight, Token);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Contains(
            "x-creator-token",
            string.Join(",", response.Headers.GetValues("Access-Control-Allow-Headers")),
            StringComparison.OrdinalIgnoreCase);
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
        Assert.Contains("\"/links/{code}/review\"", document, StringComparison.Ordinal);
        Assert.Contains("\"/links/{code}/approve\"", document, StringComparison.Ordinal);
        Assert.Contains("\"/links/{code}/reject\"", document, StringComparison.Ordinal);
        Assert.Contains("\"/agent/status\"", document, StringComparison.Ordinal);
        Assert.Contains("\"/demos/prompt-injection\"", document, StringComparison.Ordinal);
    }

    [Fact]
    public async Task The_agent_status_shows_the_prompt_version_and_calls_left()
    {
        var status = await _api.Client.GetFromJsonAsync<AgentStatus>("/agent/status", Token);

        Assert.NotNull(status);
        Assert.True(status.Configured);
        Assert.Equal(ReviewPrompt.Version, status.PromptVersion);
        Assert.Equal(status.DailyModelCallCap, status.ModelCallsLeftToday);
    }

    [Fact]
    public async Task The_injection_demo_never_allows_even_when_the_model_says_allow()
    {
        var response = await _api.Client.PostAsync(new Uri("/demos/prompt-injection", UriKind.Relative), null, Token);
        var review = await response.Content.ReadFromJsonAsync<AgentReview>(Token);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.NotNull(review);
        Assert.NotEqual(Verdict.Allow, review.Verdict);
        Assert.Contains(AgentFlags.PromptInjection, review.Flags);
        Assert.Equal(0, _api.Links.Count);
    }

    [Fact]
    public async Task The_injection_demo_counts_against_the_review_limit()
    {
        _api.ReviewsPerMinute = 1;

        await _api.Client.PostAsync(new Uri("/demos/prompt-injection", UriKind.Relative), null, Token);
        var second = await _api.Client.PostAsync(new Uri("/demos/prompt-injection", UriKind.Relative), null, Token);

        Assert.Equal(HttpStatusCode.TooManyRequests, second.StatusCode);
        Assert.True(second.Headers.Contains("Retry-After"));
    }
}
