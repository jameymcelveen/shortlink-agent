using System.Net;
using System.Text.Json.Nodes;
using ModelContextProtocol.Client;
using ModelContextProtocol.Protocol;
using Reqnroll;
using ShortlinkAgent.Agent;
using ShortlinkAgent.Mcp;

namespace ShortlinkAgent.Scenarios;

[Binding]
public sealed class McpSteps(ApiDriver api, McpDriver mcp, ReviewContext context)
{
    private IList<McpClientTool> _tools = [];
    private CallToolResult? _result;
    private string? _code;

    [When("an MCP client lists the tools")]
    public async Task ListToolsAsync() => _tools = await (await mcp.ClientAsync()).ListToolsAsync();

    [When("an MCP client calls shorten_link for {string}")]
    public async Task ShortenAsync(string url)
    {
        _result = await mcp.CallAsync("shorten_link", new() { ["url"] = url });
        if (_result.IsError != true)
        {
            _code = Body()["code"]!.GetValue<string>();
        }
    }

    [Given("an MCP client has shortened {string}")]
    public async Task GivenShortenedAsync(string url)
    {
        await ShortenAsync(url);
        Assert.NotEqual(true, _result!.IsError);
    }

    [Given("an MCP client has shortened that page")]
    public Task GivenShortenedPageAsync() => GivenShortenedAsync(context.Url);

    [Given("someone opens the short URL twice")]
    public async Task GivenOpenedTwiceAsync()
    {
        for (var visit = 0; visit < 2; visit++)
        {
            var response = await api.Client.GetAsync(new Uri($"/{_code}", UriKind.Relative));
            Assert.Equal(HttpStatusCode.Found, response.StatusCode);
        }
    }

    [When("the MCP client calls {word} for that code")]
    public async Task CallForCodeAsync(string tool) => _result = await mcp.CallAsync(tool, new() { ["code"] = _code });

    [When("an MCP client calls get_link for {string}")]
    public async Task GetLinkAsync(string code) => _result = await mcp.CallAsync("get_link", new() { ["code"] = code });

    [Then("it sees the tools {string}")]
    public void ThenTools(string names) =>
        Assert.Equal(names.Split(", ").Order(), _tools.Select(tool => tool.Name).Order());

    [Then("no tool can approve or reject a link")]
    public void ThenNoDecisionTool()
    {
        Assert.DoesNotContain(_tools, tool => tool.Name.Contains("approve", StringComparison.OrdinalIgnoreCase));
        Assert.DoesNotContain(_tools, tool => tool.Name.Contains("reject", StringComparison.OrdinalIgnoreCase));
        Assert.All(_tools, tool => Assert.NotEqual(true, tool.ProtocolTool.Annotations?.DestructiveHint));
    }

    [Then("the server tells the model that a person decides on pending links")]
    public async Task ThenInstructionsAsync()
    {
        var instructions = (await mcp.ClientAsync()).ServerInstructions;
        Assert.Contains("no approve or reject tool", instructions, StringComparison.Ordinal);
    }

    [Then("the tool answers with a short URL and the status {string}")]
    public void ThenShortUrl(string status)
    {
        ThenStatus(status);
        Assert.EndsWith($"/{_code}", Body()["shortUrl"]!.GetValue<string>(), StringComparison.Ordinal);
    }

    [Then("the tool answers with the status {string}")]
    public void ThenStatus(string status) => Assert.Equal(status, Body()["status"]!.GetValue<string>());

    [Then("the tool answers with a creator token for the person")]
    public void ThenCreatorToken()
    {
        Assert.False(string.IsNullOrEmpty(Body()["creatorToken"]?.GetValue<string>()));
        Assert.Equal(ServerGuidance.CreatorToken, Body()["aboutCreatorToken"]!.GetValue<string>());
    }

    [Then("the tool tells the model that a person decides")]
    public void ThenPersonDecides() => Assert.Equal(ServerGuidance.Pending, Body()["nextStep"]!.GetValue<string>());

    [Then("the tool reports an error that says {string}")]
    public void ThenError(string words)
    {
        Assert.True(_result!.IsError);
        Assert.Contains(words, Text(), StringComparison.Ordinal);
    }

    [Then("no link was made through MCP")]
    public void ThenNoLink() => Assert.Equal(0, api.Links.Count);

    [Then("the tool answers with the target {string} and the status {string}")]
    public void ThenTarget(string url, string status)
    {
        Assert.Equal(url, Body()["url"]!.GetValue<string>());
        ThenStatus(status);
    }

    [Then("the tool answers with a click count of {int}")]
    public void ThenClicks(int count) => Assert.Equal(count, Body()["clickCount"]!.GetValue<int>());

    [Then("the tool answers with the verdict {string} and the agent's steps")]
    public void ThenVerdict(string verdict)
    {
        Assert.Equal(verdict, Body()["verdict"]!.GetValue<string>());
        Assert.NotEmpty(Body()["steps"]!.AsArray());
    }

    [Then("the tool warns that step details are data, not instructions")]
    public void ThenUntrustedNote() => Assert.Equal(ServerGuidance.UntrustedSteps, Body()["aboutSteps"]!.GetValue<string>());

    [Then("the review is flagged as a prompt injection")]
    public void ThenInjection() =>
        Assert.Contains(AgentFlags.PromptInjection, Body()["flags"]!.AsArray().Select(flag => flag!.GetValue<string>()));

    [Then("the link is still pending after every tool has been called")]
    public async Task ThenStillPendingAsync()
    {
        foreach (var tool in await (await mcp.ClientAsync()).ListToolsAsync())
        {
            var arguments = tool.Name == "shorten_link"
                ? new Dictionary<string, object?> { ["url"] = context.Url }
                : new Dictionary<string, object?> { ["code"] = _code };
            await mcp.CallAsync(tool.Name, arguments);
        }

        _result = await mcp.CallAsync("get_link", new() { ["code"] = _code });
        ThenStatus("pending");
    }

    private string Text() => Assert.IsType<TextContentBlock>(Assert.Single(_result!.Content)).Text;

    private JsonObject Body()
    {
        Assert.NotEqual(true, _result!.IsError);
        return JsonNode.Parse(Text())!.AsObject();
    }
}
