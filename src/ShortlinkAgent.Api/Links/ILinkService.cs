namespace ShortlinkAgent.Links;

public interface ILinkService
{
    Task<Result<CreateLinkResult>> CreateAsync(CreateLinkRequest request, CancellationToken cancellationToken);

    /// <summary>Returns the address to redirect to and records the click, or null when the code is unknown.</summary>
    Task<string?> OpenAsync(string code, CancellationToken cancellationToken);

    /// <summary>Returns null when the code is unknown.</summary>
    Task<LinkStats?> GetStatsAsync(string code, CancellationToken cancellationToken);
}
