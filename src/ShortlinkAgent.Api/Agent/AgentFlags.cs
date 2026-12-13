namespace ShortlinkAgent.Agent;

/// <summary>Short labels for why code, not the model, shaped a verdict. Stored with each review.</summary>
public static class AgentFlags
{
    public const string NotConfigured = "agent-not-configured";
    public const string DailyCapReached = "daily-cap-reached";
    public const string ModelError = "model-error";
    public const string UnreadableAnswer = "unreadable-answer";
    public const string PromptInjection = "prompt-injection";
    public const string PageNotSeen = "page-not-seen";
    public const string ToolMisuse = "tool-misuse";
}
