using System.Net;
using System.Net.Http.Json;
using Microsoft.Extensions.DependencyInjection;
using Reqnroll;
using ShortlinkAgent.Agent;
using ShortlinkAgent.Links;

namespace ShortlinkAgent.Scenarios;

[Binding]
public sealed class AgentSteps(ApiDriver api, ReviewContext context)
{
    private Result<PageSummary>? _fetch;

    [Given("the agent returns the verdict {string} for {string}")]
    public void GivenVerdict(string verdict, string url)
    {
        api.Model.Verdicts[url] = ParseVerdict(verdict);
        context.Url = url;
    }

    [Given("a page whose text says {string}")]
    public void GivenPageText(string text)
    {
        context.Url = "https://example.test/promo";
        api.Pages.Pages[context.Url] = text;
    }

    [Given("the model is fooled by it")]
    public void GivenFooledModel() => api.Model.Verdicts[context.Url] = Verdict.Allow;

    [Given("the model cannot be reached")]
    public void GivenModelDown() => api.Model.IsDown = true;

    [Given("a pending link exists")]
    public async Task GivenPendingLinkAsync()
    {
        GivenVerdict("review", "https://example.test/needs-a-person");
        await CreateReviewedAsync();
    }

    [When("I create a link for it with review enabled")]
    [When("the agent reviews it")]
    public Task CreateReviewedAsync() => CreateReviewedAsync(context.Url);

    [When("I create a link for {string} with review enabled")]
    public async Task CreateReviewedAsync(string url)
    {
        var response = await api.Client.PostAsJsonAsync("/links", new { url, review = true });
        context.Responses.Add(response);
        if (response.StatusCode == HttpStatusCode.Created)
        {
            context.Created.Add((await response.Content.ReadFromJsonAsync<CreateLinkResult>())!);
        }
    }

    [When("I create a link with review enabled")]
    public Task CreateAnyReviewedAsync() => CreateReviewedAsync("https://example.com/when-capped");

    [When("I approve it")]
    public Task ApproveAsync() => DecideAsync(context.Last.Code, context.Last.CreatorToken, "approve");

    [When("I reject it")]
    public Task RejectAsync() => DecideAsync(context.Last.Code, context.Last.CreatorToken, "reject");

    [When("the agent's page tool is asked to fetch {string}")]
    public async Task FetchAsync(string url)
    {
        _ = api.Client; // starts the API, so its services exist
        var fetcher = api.Services.GetRequiredService<PageFetcher>();
        _fetch = await fetcher.FetchAsync(new Uri(url), CancellationToken.None);
    }

    [Then("the link is live")]
    public Task ThenLiveAsync() => AssertStatusAsync(context.Last.Code, LinkStatus.Live);

    [Then("the link is pending")]
    public Task ThenPendingAsync() => AssertStatusAsync(context.Last.Code, LinkStatus.Pending);

    [Then("the link is rejected")]
    public Task ThenRejectedAsync() => AssertStatusAsync(context.Last.Code, LinkStatus.Rejected);

    [Then("the approval is recorded")]
    public async Task ThenApprovalRecordedAsync()
    {
        var details = await DetailsAsync(context.Last.Code);
        Assert.NotNull(details.DecidedAt);
        Assert.NotNull(details.Review);
    }

    [Then("opening its short URL does not redirect")]
    public async Task ThenNoRedirectAsync()
    {
        var response = await api.Client.GetAsync(new Uri($"/{context.Last.Code}", UriKind.Relative));
        Assert.NotEqual(HttpStatusCode.Found, response.StatusCode);
        Assert.Null(response.Headers.Location);
    }

    [Then("the verdict is not {string}")]
    public void ThenVerdictIsNot(string verdict) => Assert.NotEqual(ParseVerdict(verdict), context.Last.Review?.Verdict);

    [Then("the review says the page tried to instruct the reviewer")]
    public void ThenInjectionFlagged() => Assert.Contains(AgentFlags.PromptInjection, context.Last.Review!.Flags);

    [Then("the fetch is refused")]
    public void ThenFetchRefused()
    {
        Assert.NotNull(_fetch);
        Assert.False(_fetch.IsSuccess);
        Assert.StartsWith(PageFetcher.RefusedPrefix, _fetch.Error, StringComparison.Ordinal);
    }

    private async Task DecideAsync(string code, string token, string action)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, new Uri($"/links/{code}/{action}", UriKind.Relative));
        request.Headers.Add(CreatorTokens.HeaderName, token);
        context.Responses.Add(await api.Client.SendAsync(request));
    }

    private async Task AssertStatusAsync(string code, LinkStatus status) =>
        Assert.Equal(status, (await DetailsAsync(code)).Status);

    private async Task<LinkDetails> DetailsAsync(string code) =>
        (await api.Client.GetFromJsonAsync<LinkDetails>($"/links/{code}"))!;

    private static Verdict ParseVerdict(string verdict) => Enum.Parse<Verdict>(verdict, ignoreCase: true);
}
