namespace ShortlinkAgent.Agent;

/// <summary>One agent run on one link: the verdict, why, and every step that led to it.</summary>
/// <param name="Flags">Guardrails that changed or set the verdict. Empty when the model's answer stood.</param>
public sealed record AgentReview(
    string Code,
    Verdict Verdict,
    string Reason,
    string? SuggestedAlias,
    string PromptVersion,
    string Model,
    long LatencyMs,
    int InputTokens,
    int OutputTokens,
    IReadOnlyList<string> Flags,
    IReadOnlyList<AgentStep> Steps,
    DateTimeOffset ReviewedAt);
