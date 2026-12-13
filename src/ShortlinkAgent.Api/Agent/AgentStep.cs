namespace ShortlinkAgent.Agent;

/// <summary>One step of an agent run, kept so the Agent trace page can replay it.</summary>
/// <param name="Kind">model, tool or guardrail.</param>
/// <param name="ElapsedMs">Time since the run started, when this step finished.</param>
public sealed record AgentStep(
    int Number,
    string Kind,
    string Title,
    string? Detail,
    long ElapsedMs,
    int? InputTokens = null,
    int? OutputTokens = null);
