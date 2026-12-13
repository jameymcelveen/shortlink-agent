using System.Net;
using System.Text.Json.Nodes;
using ModelContextProtocol.Protocol;
using ShortlinkAgent.Mcp;

namespace ShortlinkAgent.UnitTests;

public sealed class ShortlinkToolsTests
{
    [Fact]
    public async Task An_unreachable_API_gives_a_plain_error_instead_of_an_exception()
    {
        using var handler = new StubHandler(_ => throw new HttpRequestException("Connection refused"));
        var result = await Tools(handler).GetLinkAsync("BCDFGHJ", TestContext.Current.CancellationToken);

        Assert.True(result.IsError);
        Assert.Contains("could not be reached", Text(result), StringComparison.Ordinal);
    }

    [Fact]
    public async Task A_malformed_code_never_reaches_the_API()
    {
        using var handler = new StubHandler(_ => new HttpResponseMessage(HttpStatusCode.OK));
        var result = await Tools(handler).GetReviewAsync("BCD/approve", TestContext.Current.CancellationToken);

        Assert.True(result.IsError);
        Assert.Empty(handler.Requested);
    }

    [Fact]
    public async Task The_API_problem_detail_is_passed_on()
    {
        using var handler = new StubHandler(_ => new HttpResponseMessage(HttpStatusCode.BadRequest)
        {
            Content = new StringContent("""{"title":"Bad Request","status":400,"detail":"The URL must be a full http or https address."}"""),
        });
        var result = await Tools(handler).ShortenLinkAsync("not a url", cancellationToken: TestContext.Current.CancellationToken);

        var body = JsonNode.Parse(Text(result))!;
        Assert.True(result.IsError);
        Assert.Equal("The URL must be a full http or https address.", body["error"]!.GetValue<string>());
        Assert.Equal(400, body["status"]!.GetValue<int>());
    }

    [Fact]
    public async Task Shorten_sends_the_review_choice_to_the_API()
    {
        string? sent = null;
        using var handler = new StubHandler(request =>
        {
            sent = request.Content!.ReadAsStringAsync().GetAwaiter().GetResult();
            return new HttpResponseMessage(HttpStatusCode.Created)
            {
                Content = new StringContent("""{"code":"BCDFGHJ","shortUrl":"https://lnk.example/BCDFGHJ","status":"live","creatorToken":"t"}"""),
            };
        });
        var result = await Tools(handler).ShortenLinkAsync(" https://example.com/ ", review: false, TestContext.Current.CancellationToken);

        Assert.NotEqual(true, result.IsError);
        Assert.Equal("""{"url":"https://example.com/","review":false}""", sent);
        Assert.Equal(ServerGuidance.Live, JsonNode.Parse(Text(result))!["nextStep"]!.GetValue<string>());
    }

    private static ShortlinkTools Tools(HttpMessageHandler handler) =>
        new(new ShortlinkApiClient(new HttpClient(handler, disposeHandler: false) { BaseAddress = new Uri("https://lnk.example/") }));

    private static string Text(CallToolResult result) => Assert.IsType<TextContentBlock>(Assert.Single(result.Content)).Text;
}
