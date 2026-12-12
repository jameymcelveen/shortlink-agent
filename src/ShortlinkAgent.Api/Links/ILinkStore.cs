namespace ShortlinkAgent.Links;

public interface ILinkStore
{
    /// <summary>Saves the link. Returns false when its code is already taken.</summary>
    Task<bool> TryAddAsync(Link link, CancellationToken cancellationToken);

    Task<Link?> FindAsync(string code, CancellationToken cancellationToken);
}
