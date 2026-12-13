namespace ShortlinkAgent.Links;

public sealed record LinkDetails(
    string Code,
    Uri ShortUrl,
    string Url,
    LinkStatus Status,
    DateTimeOffset CreatedAt,
    DateTimeOffset? ExpiresAt,
    DateTimeOffset? DecidedAt,
    ReviewSummary? Review);
