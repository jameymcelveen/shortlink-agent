using System.Collections.Concurrent;
using ShortlinkAgent.Links;

namespace ShortlinkAgent.Scenarios;

public sealed class InMemoryLinkStore : ILinkStore
{
    private readonly ConcurrentDictionary<string, Link> _links = new(StringComparer.Ordinal);

    public int Count => _links.Count;

    public Task<bool> TryAddAsync(Link link, CancellationToken cancellationToken) =>
        Task.FromResult(_links.TryAdd(link.Code, link));

    public Task<Link?> FindAsync(string code, CancellationToken cancellationToken) =>
        Task.FromResult(_links.GetValueOrDefault(code));
}
