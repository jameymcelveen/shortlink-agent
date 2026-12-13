namespace ShortlinkAgent.Links;

public sealed record Link(string Code, string Url, DateTimeOffset CreatedAt)
{
    public const int MaxUrlLength = 2048;

    public LinkStatus Status { get; init; } = LinkStatus.Live;

    /// <summary>When the link stops redirecting. Visitor links last 7 days.</summary>
    public DateTimeOffset? ExpiresAt { get; init; }

    /// <summary>SHA-256 of the creator token, so only the creator can approve or reject. The token itself is never stored.</summary>
    public string? CreatorTokenHash { get; init; }

    /// <summary>When a person approved or rejected the link.</summary>
    public DateTimeOffset? DecidedAt { get; init; }

    public bool IsExpiredAt(DateTimeOffset now) => ExpiresAt is { } expires && now >= expires;
}
