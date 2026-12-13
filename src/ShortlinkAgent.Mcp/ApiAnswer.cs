using System.Text.Json.Nodes;

namespace ShortlinkAgent.Mcp;

/// <summary>What the API said: the HTTP status, the JSON body if there was one, and how long to wait after a 429.</summary>
public sealed record ApiAnswer(int Status, JsonNode? Body, TimeSpan? RetryAfter)
{
    /// <summary>The API did not answer: it is down, the address is wrong, or the call timed out.</summary>
    public static ApiAnswer Unreachable { get; } = new(0, null, null);

    public bool IsSuccess => Status is >= 200 and < 300;
}
