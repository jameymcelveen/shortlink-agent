using ShortlinkAgent.Links;

namespace ShortlinkAgent.UnitTests;

public sealed class FakeLinkStore : ILinkStore
{
    public List<Link> Saved { get; } = [];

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
}
