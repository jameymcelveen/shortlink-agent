using System.Collections.Concurrent;
using ShortlinkAgent.Agent;
using ShortlinkAgent.Links;

namespace ShortlinkAgent.Scenarios;

public sealed class InMemoryLinkStore : ILinkStore
{
    private readonly ConcurrentDictionary<string, Link> _links = new(StringComparer.Ordinal);
    private readonly ConcurrentDictionary<string, AgentReview> _reviews = new(StringComparer.Ordinal);

    public int Count => _links.Count;

    public Task<bool> TryAddAsync(Link link, CancellationToken cancellationToken) =>
        Task.FromResult(_links.TryAdd(link.Code, link));

    public Task<Link?> FindAsync(string code, CancellationToken cancellationToken) =>
        Task.FromResult(_links.GetValueOrDefault(code));

    public Task<bool> TryChangeStatusAsync(
        string code,
        LinkStatus expected,
        LinkStatus newStatus,
        DateTimeOffset? decidedAt,
        CancellationToken cancellationToken) =>
        Task.FromResult(_links.TryGetValue(code, out var link)
            && link.Status == expected
            && _links.TryUpdate(code, link with { Status = newStatus, DecidedAt = decidedAt }, link));

    public Task AddReviewAsync(AgentReview review, CancellationToken cancellationToken)
    {
        _reviews[review.Code] = review;
        return Task.CompletedTask;
    }

    public Task<AgentReview?> FindReviewAsync(string code, CancellationToken cancellationToken) =>
        Task.FromResult(_reviews.GetValueOrDefault(code));
}
