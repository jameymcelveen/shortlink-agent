namespace ShortlinkAgent.Agent;

/// <param name="Text">The answer, when the model did not ask for a tool.</param>
/// <param name="Model">The model that answered, as the service names it.</param>
public sealed record ModelReply(string? Text, IReadOnlyList<ToolCall> ToolCalls, int InputTokens, int OutputTokens, string Model);
