namespace ShortlinkAgent.Links;

/// <param name="CreatorToken">
/// Proof that the caller created this link. Send it as X-Creator-Token to approve or reject. It is shown once and only
/// its hash is stored.
/// </param>
/// <param name="Notice">A plain sentence for the person when the link did not go live, such as the daily cap.</param>
public sealed record CreateLinkResult(
    string Code,
    Uri ShortUrl,
    LinkStatus Status,
    string CreatorToken,
    DateTimeOffset? ExpiresAt,
    ReviewSummary? Review,
    string? Notice);
