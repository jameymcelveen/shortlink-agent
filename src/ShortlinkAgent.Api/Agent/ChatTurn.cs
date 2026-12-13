namespace ShortlinkAgent.Agent;

/// <summary>One message in the conversation with the model.</summary>
public sealed record ChatTurn(ChatRole Role, string? Text, string? ToolCallId = null, IReadOnlyList<ToolCall>? ToolCalls = null)
{
    public static ChatTurn System(string text) => new(ChatRole.System, text);

    public static ChatTurn User(string text) => new(ChatRole.User, text);

    public static ChatTurn AssistantCalls(IReadOnlyList<ToolCall> calls) => new(ChatRole.Assistant, null, ToolCalls: calls);

    public static ChatTurn ToolResult(string toolCallId, string text) => new(ChatRole.Tool, text, toolCallId);
}
