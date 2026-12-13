using System.Text.Json;
using ShortlinkAgent.Agent;

namespace ShortlinkAgent.UnitTests;

/// <summary>Plays back the replies a test lines up, and keeps every request it got.</summary>
public sealed class FakeChatModel : IChatModel
{
    private readonly Queue<Func<ChatRequest, ModelReply>> _replies = new();

    public List<ChatRequest> Requests { get; } = [];

    public FakeChatModel ThenCallsTool(string url, string name = ReviewPrompt.ToolName)
    {
        _replies.Enqueue(_ => new ModelReply(null, [new ToolCall($"call-{_replies.Count}", name, JsonSerializer.Serialize(new { url }))], 50, 10, "fake-model"));
        return this;
    }

    public FakeChatModel ThenAnswers(string verdict, string reason = "Looks fine.", string? alias = null)
    {
        var text = JsonSerializer.Serialize(new { verdict, reason, suggested_alias = alias });
        return ThenSays(text);
    }

    public FakeChatModel ThenSays(string text)
    {
        _replies.Enqueue(_ => new ModelReply(text, [], 70, 30, "fake-model"));
        return this;
    }

    public FakeChatModel ThenFails()
    {
        _replies.Enqueue(_ => throw new HttpRequestException("down"));
        return this;
    }

    public Task<ModelReply> CompleteAsync(ChatRequest request, CancellationToken cancellationToken)
    {
        Requests.Add(request);
        return Task.FromResult(_replies.Dequeue()(request));
    }
}
