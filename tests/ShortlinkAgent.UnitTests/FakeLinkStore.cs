using ShortlinkAgent.Agent;
using ShortlinkAgent.Links;

namespace ShortlinkAgent.UnitTests;

public sealed class FakeLinkStore : ILinkStore
{
    public List<Link> Saved { get; } = [];

    public List<AgentReview> Reviews { get; } = [];

    public Task<bool> TryAddAsync(Link link, CancellationToken cancellationToken)
    {
        if (Saved.Exists(saved => saved.Code == link.Code))
        {
            return Task.FromResult(false);
        }

        Saved.Add(link);
        return Task.FromResult(true);
    }

    public Task<Link?> FindAsync(string code, CancellationToken cancellationToken) =>
        Task.FromResult(Saved.Find(saved => saved.Code == code));

    public Task<bool> TryChangeStatusAsync(
        string code,
        LinkStatus expected,
        LinkStatus newStatus,
        DateTimeOffset? decidedAt,
        CancellationToken cancellationToken)
    {
        var index = Saved.FindIndex(saved => saved.Code == code && saved.Status == expected);
        if (index < 0)
        {
            return Task.FromResult(false);
        }

        Saved[index] = Saved[index] with { Status = newStatus, DecidedAt = decidedAt };
        return Task.FromResult(true);
    }

    public Task AddReviewAsync(AgentReview review, CancellationToken cancellationToken)
    {
        Reviews.Add(review);
        return Task.CompletedTask;
    }

    public Task<AgentReview?> FindReviewAsync(string code, CancellationToken cancellationToken) =>
        Task.FromResult(Reviews.LastOrDefault(review => review.Code == code));
}
