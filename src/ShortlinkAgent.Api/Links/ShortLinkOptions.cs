using System.ComponentModel.DataAnnotations;

namespace ShortlinkAgent.Links;

public sealed class ShortLinkOptions
{
    public const string SectionName = "ShortLinks";

    /// <summary>Public address of this service. Short URLs are built from it, not from the Host header.</summary>
    [Required]
    public Uri? PublicBaseUrl { get; set; }

    /// <summary>
    /// Web app origins allowed to call this API from a browser, such as https://agents-for-good.jamey.co.
    /// Empty means no browser origin is allowed.
    /// </summary>
    public IList<string> WebOrigins { get; } = [];

    /// <summary>
    /// Header that carries the visitor's address when a trusted proxy sits in front, such as CF-Connecting-IP behind
    /// Cloudflare. Leave it empty when clients connect directly. Only set it when the origin accepts traffic from
    /// that proxy alone, or anyone could pick their own address and dodge the rate limit.
    /// </summary>
    public string? ClientAddressHeader { get; set; }

    [Range(1, int.MaxValue)]
    public int RequestsPerMinute { get; set; } = 60;

    /// <summary>How long a visitor's link redirects before it expires.</summary>
    [Range(typeof(TimeSpan), "00:01:00", "365.00:00:00")]
    public TimeSpan VisitorLinkLifetime { get; set; } = TimeSpan.FromDays(7);

    [Range(1, 100)]
    public int RecentClicks { get; set; } = 10;

    /// <summary>How long a redirect may wait for its click to be recorded.</summary>
    [Range(typeof(TimeSpan), "00:00:00.001", "00:00:30")]
    public TimeSpan ClickTimeout { get; set; } = TimeSpan.FromSeconds(2);
}
