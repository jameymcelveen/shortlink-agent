namespace ShortlinkAgent.Agent;

/// <summary>Stands in when no model is configured. The agent checks first and never calls it.</summary>
public sealed class UnconfiguredChatModel : IChatModel
{
    public Task<ModelReply> CompleteAsync(ChatRequest request, CancellationToken cancellationToken) =>
        throw new InvalidOperationException("No model is configured. Set AzureOpenAI:Endpoint and AzureOpenAI:Deployment.");
}
