namespace ShortlinkAgent.Agent;

/// <summary>A chat model that can call tools and answer in a JSON schema. Azure OpenAI in production, a script in tests.</summary>
public interface IChatModel
{
    /// <summary>Throws when the service cannot be reached. The agent turns that into a verdict a person checks.</summary>
    Task<ModelReply> CompleteAsync(ChatRequest request, CancellationToken cancellationToken);
}
