using ShortlinkAgent.Agent;

namespace ShortlinkAgent.Links;

public interface ILinkStore
{
    /// <summary>Saves the link. Returns false when its code is already taken.</summary>
    Task<bool> TryAddAsync(Link link, CancellationToken cancellationToken);

    Task<Link?> FindAsync(string code, CancellationToken cancellationToken);

    /// <summary>
    /// Moves a link from one status to another. Returns false when the link is no longer in the expected status, so two
    /// decisions on the same link cannot both win.
    /// </summary>
    Task<bool> TryChangeStatusAsync(
        string code,
        LinkStatus expected,
        LinkStatus newStatus,
        DateTimeOffset? decidedAt,
        CancellationToken cancellationToken);

    Task AddReviewAsync(AgentReview review, CancellationToken cancellationToken);

    /// <summary>The newest agent review of a link, or null when it was never reviewed.</summary>
    Task<AgentReview?> FindReviewAsync(string code, CancellationToken cancellationToken);
}
