namespace ShortlinkAgent.Agent;

/// <summary>What the web app may know about the agent. No endpoint, key or identity.</summary>
public sealed record AgentStatus(
    bool Configured,
    string PromptVersion,
    int DailyModelCallCap,
    int ModelCallsLeftToday,
    int ReviewsPerMinute);
