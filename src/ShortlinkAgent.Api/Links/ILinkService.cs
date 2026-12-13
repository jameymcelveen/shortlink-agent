using ShortlinkAgent.Agent;

namespace ShortlinkAgent.Links;

public interface ILinkService
{
    /// <summary>Creates a link. With review on, the agent decides whether it goes live now or waits for a person.</summary>
    Task<Result<CreateLinkResult>> CreateAsync(CreateLinkRequest request, CancellationToken cancellationToken);

    /// <summary>Says what a visitor gets, and records a click when it is a redirect.</summary>
    Task<OpenResult> OpenAsync(string code, CancellationToken cancellationToken);

    /// <summary>Returns null when the code is unknown.</summary>
    Task<LinkStats?> GetStatsAsync(string code, CancellationToken cancellationToken);

    /// <summary>Returns null when the code is unknown.</summary>
    Task<LinkDetails?> GetDetailsAsync(string code, CancellationToken cancellationToken);

    /// <summary>The agent's full run on a link, or null when the code is unknown or was never reviewed.</summary>
    Task<AgentReview?> GetReviewAsync(string code, CancellationToken cancellationToken);

    /// <summary>The human gate. Only the creator, holding the creator token, can approve or reject a pending link.</summary>
    Task<DecisionResult> DecideAsync(string code, string? creatorToken, bool approve, CancellationToken cancellationToken);
}
