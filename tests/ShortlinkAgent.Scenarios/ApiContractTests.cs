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
