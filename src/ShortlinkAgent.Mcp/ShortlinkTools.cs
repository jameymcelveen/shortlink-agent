using System.ComponentModel;
using System.Globalization;
using System.Text.Json;
using System.Text.Json.Nodes;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;

namespace ShortlinkAgent.Mcp;

/// <summary>
/// The MCP tools. Each one is a thin call to the HTTP API plus plain guidance for the calling model.
/// There is deliberately no approve or reject tool: the human gate stays with people.
/// </summary>
[McpServerToolType]
public sealed class ShortlinkTools(IShortlinkApi api)
{
    private static readonly JsonSerializerOptions _indented = new() { WriteIndented = true };

    [McpServerTool(Name = "shorten_link", Title = "Shorten a link", Destructive = false, OpenWorld = true)]
    [Description("Make a short link for a public http or https address. With review on (the default) the API's review agent reads the page first: a safe page goes live, anything doubtful stays pending until a person approves it. Returns shortUrl, status, the agent's review and a one-time creatorToken for the person.")]
    public async Task<CallToolResult> ShortenLinkAsync(
        [Description("The full public address to shorten, starting with https:// or http://.")] string url,
        [Description("Let the review agent read the page first. Leave on unless the person asks for speed over safety.")] bool review = true,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(url))
        {
            return Refused("Give the full address to shorten, such as https://example.org/page.");
        }

        var answer = await api.CreateAsync(url.Trim(), review, cancellationToken);
        if (!answer.IsSuccess || answer.Body is not JsonObject link)
        {
            return Failed(answer, "The API did not make the link.");
        }

        link["nextStep"] = ServerGuidance.ForStatus(link["status"]?.GetValue<string>());
        link["aboutCreatorToken"] = ServerGuidance.CreatorToken;
        return Answer(link);
    }

    [McpServerTool(Name = "get_link", Title = "Get a short link", ReadOnly = true, Idempotent = true, OpenWorld = true)]
    [Description("Read a short link by its code: target address, status (live, pending or rejected), when it was made, when it expires, when a person decided, and the review summary.")]
    public Task<CallToolResult> GetLinkAsync(
        [Description("The short code, the part after the last slash of the short URL.")] string code,
        CancellationToken cancellationToken = default) =>
        ReadAsync(code, api.GetLinkAsync, link =>
        {
            link["nextStep"] = ServerGuidance.ForStatus(link["status"]?.GetValue<string>());
        }, cancellationToken);

    [McpServerTool(Name = "get_link_stats", Title = "Count clicks", ReadOnly = true, Idempotent = true, OpenWorld = true)]
    [Description("Count the clicks on a short link and list the most recent click times.")]
    public Task<CallToolResult> GetLinkStatsAsync(
        [Description("The short code.")] string code,
        CancellationToken cancellationToken = default) =>
        ReadAsync(code, api.GetStatsAsync, _ => { }, cancellationToken);

    [McpServerTool(Name = "get_review", Title = "Show the agent's review", ReadOnly = true, Idempotent = true, OpenWorld = true)]
    [Description("Show the review agent's full run for a link: verdict, reason, flags, every step and tool call, prompt version, model, tokens and latency. Use it to explain to a person why a link is pending.")]
    public Task<CallToolResult> GetReviewAsync(
        [Description("The short code.")] string code,
        CancellationToken cancellationToken = default) =>
        ReadAsync(code, api.GetReviewAsync, review =>
        {
            review["aboutSteps"] = ServerGuidance.UntrustedSteps;
        }, cancellationToken);

    private static async Task<CallToolResult> ReadAsync(
        string code,
        Func<string, CancellationToken, Task<ApiAnswer>> call,
        Action<JsonObject> annotate,
        CancellationToken cancellationToken)
    {
        if (!ShortCodes.IsWellFormed(code))
        {
            return Refused("That is not a short code. Use the letters after the last slash of the short URL.");
        }

        var answer = await call(code, cancellationToken);
        if (!answer.IsSuccess || answer.Body is not JsonObject body)
        {
            return Failed(answer, answer.Status == 404 ? "Nothing was found for that code." : "The API refused the request.");
        }

        annotate(body);
        return Answer(body);
    }

    private static CallToolResult Answer(JsonObject body) => new()
    {
        Content = [new TextContentBlock { Text = body.ToJsonString(_indented) }],
    };

    private static CallToolResult Refused(string error) => Error(new JsonObject { ["error"] = error });

    private static CallToolResult Failed(ApiAnswer answer, string error)
    {
        if (answer == ApiAnswer.Unreachable)
        {
            return Refused($"The shortlink API could not be reached. Check {ShortlinkApiOptions.EnvironmentVariable} and try again later.");
        }

        var body = new JsonObject
        {
            ["error"] = Detail(answer.Body) ?? error,
            ["status"] = answer.Status,
        };
        if (answer.RetryAfter is { } wait)
        {
            body["retryAfterSeconds"] = (int)Math.Ceiling(wait.TotalSeconds);
            body["error"] = string.Create(CultureInfo.InvariantCulture, $"Too many requests. Wait {(int)Math.Ceiling(wait.TotalSeconds)} seconds before trying again.");
        }

        return Error(body);
    }

    private static string? Detail(JsonNode? problem) =>
        problem is JsonObject json && json["detail"] is JsonValue detail && detail.TryGetValue<string>(out var text) ? text : null;

    private static CallToolResult Error(JsonObject body) => new()
    {
        IsError = true,
        Content = [new TextContentBlock { Text = body.ToJsonString(_indented) }],
    };
}
