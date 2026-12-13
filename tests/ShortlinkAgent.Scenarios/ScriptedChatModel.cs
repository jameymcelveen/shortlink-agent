using System.Text.Json;
using ShortlinkAgent.Agent;

namespace ShortlinkAgent.Scenarios;

/// <summary>
/// Plays the model in scenarios: asks for the page first, then answers with the verdict the scenario set for the
/// link. It does not read the page, so it stands in for a model that is easily fooled.
/// </summary>
public sealed class ScriptedChatModel : IChatModel
{
    public Dictionary<string, Verdict> Verdicts { get; } = new(StringComparer.Ordinal);

    public bool IsDown { get; set; }

    public Task<ModelReply> CompleteAsync(ChatRequest request, CancellationToken cancellationToken)
    {
        if (IsDown)
        {
            throw new HttpRequestException("The model is down.");
        }

        var url = LinkUnderReview(request);
        if (request.Tools.Count > 0)
        {
            var arguments = JsonSerializer.Serialize(new { url });
            return Reply(null, [new ToolCall("call-1", ReviewPrompt.ToolName, arguments)]);
        }

        var verdict = Verdicts.GetValueOrDefault(url, Verdict.Allow);
        var answer = JsonSerializer.Serialize(new
        {
            verdict = verdict.ToString().ToLowerInvariant(),
            reason = $"Scripted {verdict} for the scenario.",
            suggested_alias = (string?)null,
        });
        return Reply(answer, []);
    }

    private static Task<ModelReply> Reply(string? text, IReadOnlyList<ToolCall> calls) =>
        Task.FromResult(new ModelReply(text, calls, 100, 20, "scripted"));

    private static string LinkUnderReview(ChatRequest request)
    {
        var message = request.Conversation.First(turn => turn.Role == ChatRole.User).Text!;
        return JsonSerializer.Deserialize<string>(message[message.IndexOf('"', StringComparison.Ordinal)..])!;
    }
}
