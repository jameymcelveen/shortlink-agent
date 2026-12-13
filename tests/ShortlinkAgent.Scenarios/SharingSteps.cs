using System.Net;
using System.Net.Http.Json;
using Microsoft.Extensions.DependencyInjection;
using Reqnroll;
using ShortlinkAgent.Agent;
using ShortlinkAgent.Links;

namespace ShortlinkAgent.Scenarios;

[Binding]
public sealed class SharingSteps(ApiDriver api, ReviewContext context, AgentSteps agent)
{
    private const string _previewBot = "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)";

    private CreateLinkResult? _first;
    private CreateLinkResult? _second;
    private HttpResponseMessage? _page;

    private HttpResponseMessage Page => _page ?? throw new InvalidOperationException("No page was opened yet.");

    [Given("a blocked link exists for {string}")]
    public async Task GivenBlockedLinkAsync(string url)
    {
        agent.GivenVerdict("block", url);
        await agent.CreateReviewedAsync();
    }

    [Given("the agent review limit is {int} per minute for one address")]
    public void GivenReviewLimit(int limit) => api.ReviewsPerMinute = limit;

    [Given("today's model call cap has been reached")]
    public void GivenCapReached()
    {
        _ = api.Client; // starts the API, so its services exist
        var budget = api.Services.GetRequiredService<IModelCallBudget>();
        while (budget.TryTake())
        {
        }
    }

    [Given("a visitor created a pending link")]
    public async Task GivenFirstVisitorAsync()
    {
        await agent.GivenPendingLinkAsync();
        _first = context.Last;
    }

    [Given("another visitor created a different pending link")]
    public async Task GivenSecondVisitorAsync()
    {
        await agent.GivenPendingLinkAsync();
        _second = context.Last;
    }

    [Given("a visitor created a live link {int} days ago")]
    public async Task GivenOldLinkAsync(int days)
    {
        api.Clock.Now = DateTimeOffset.UtcNow.AddDays(-days);
        var response = await api.Client.PostAsJsonAsync("/links", new { url = "https://example.com/old" });
        context.Created.Add((await response.Content.ReadFromJsonAsync<CreateLinkResult>())!);
        api.Clock.Now = null;
    }

    [When("a link preview bot opens its short URL")]
    public async Task BotOpensAsync()
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, new Uri($"/{context.Last.Code}", UriKind.Relative));
        request.Headers.UserAgent.ParseAdd(_previewBot);
        _page = await api.Client.SendAsync(request);
    }

    [When("someone opens its short URL")]
    public async Task SomeoneOpensAsync() =>
        _page = await api.Client.GetAsync(new Uri($"/{context.Last.Code}", UriKind.Relative));

    [When("one address asks for {int} agent reviews within a minute")]
    public async Task AskForReviewsAsync(int count)
    {
        for (var i = 0; i < count; i++)
        {
            await agent.CreateReviewedAsync($"https://example.com/review/{i}");
        }
    }

    [When("the first visitor tries to approve the other visitor's link")]
    public async Task ApproveOthersAsync()
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, new Uri($"/links/{_second!.Code}/approve", UriKind.Relative));
        request.Headers.Add(CreatorTokens.HeaderName, _first!.CreatorToken);
        context.Responses.Add(await api.Client.SendAsync(request));
    }

    [Then("it gets a page with an Open Graph title of {string}")]
    public async Task ThenOpenGraphTitleAsync(string title)
    {
        Assert.Equal("text/html", Page.Content.Headers.ContentType?.MediaType);
        Assert.Contains($"<meta property=\"og:title\" content=\"{title}\">", await Page.Content.ReadAsStringAsync(), StringComparison.Ordinal);
    }

    [Then("it is not redirected")]
    [Then("they are not redirected")]
    public void ThenNotRedirected()
    {
        Assert.NotEqual(HttpStatusCode.Found, Page.StatusCode);
        Assert.Null(Page.Headers.Location);
    }

    [Then("the page does not mention {string}")]
    public async Task ThenPageDoesNotMentionAsync(string text) =>
        Assert.DoesNotContain(text, await Page.Content.ReadAsStringAsync(), StringComparison.OrdinalIgnoreCase);

    [Then("they see a page that says the link has expired")]
    public async Task ThenExpiredAsync()
    {
        Assert.Equal(HttpStatusCode.Gone, Page.StatusCode);
        Assert.Contains("This link has expired", await Page.Content.ReadAsStringAsync(), StringComparison.Ordinal);
    }

    [Then("the sixth request is refused with status {int}")]
    public void ThenSixthRefused(int status)
    {
        Assert.Equal(6, context.Responses.Count);
        Assert.All(context.Responses.Take(5), response => Assert.Equal(HttpStatusCode.Created, response.StatusCode));
        Assert.Equal((HttpStatusCode)status, context.Responses[5].StatusCode);
    }

    [Then("the response says when to try again")]
    public void ThenRetryAfter() => Assert.NotNull(context.LastResponse.Headers.RetryAfter);

    [Then("the response says the agent is resting until tomorrow")]
    public void ThenResting() => Assert.Contains("resting until tomorrow", context.Last.Notice, StringComparison.Ordinal);

    [Then("the request is refused")]
    public void ThenRefused() => Assert.Equal(HttpStatusCode.Forbidden, context.LastResponse.StatusCode);

    [Then("the other link stays pending")]
    public async Task ThenOtherStaysPendingAsync()
    {
        var details = await api.Client.GetFromJsonAsync<LinkDetails>($"/links/{_second!.Code}");
        Assert.Equal(LinkStatus.Pending, details!.Status);
    }
}
