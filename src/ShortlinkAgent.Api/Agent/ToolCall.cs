namespace ShortlinkAgent.Agent;

/// <param name="Arguments">The arguments as the model wrote them, a JSON object. Untrusted.</param>
public sealed record ToolCall(string Id, string Name, string Arguments);
