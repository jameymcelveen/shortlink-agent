namespace ShortlinkAgent.Mcp;

/// <summary>The API calls the tools make. Approve and reject are left out on purpose: a person decides those.</summary>
public interface IShortlinkApi
{
    Task<ApiAnswer> CreateAsync(string url, bool review, CancellationToken cancellationToken);

    Task<ApiAnswer> GetLinkAsync(string code, CancellationToken cancellationToken);

    Task<ApiAnswer> GetStatsAsync(string code, CancellationToken cancellationToken);

    Task<ApiAnswer> GetReviewAsync(string code, CancellationToken cancellationToken);
}
