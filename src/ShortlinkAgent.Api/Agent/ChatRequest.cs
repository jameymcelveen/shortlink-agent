namespace ShortlinkAgent.Agent;

/// <param name="Tools">Tools the model may call on this turn. Empty means it must answer.</param>
/// <param name="AnswerSchemaName">Name of the JSON schema the answer must match.</param>
/// <param name="AnswerSchema">The JSON schema itself. The model's answer is held to it (structured output).</param>
public sealed record ChatRequest(
    IReadOnlyList<ChatTurn> Conversation,
    IReadOnlyList<ToolSpec> Tools,
    string AnswerSchemaName,
    string AnswerSchema);
