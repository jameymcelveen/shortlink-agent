using System.ComponentModel.DataAnnotations;

namespace ShortlinkAgent.Links;

public sealed class ShortLinkOptions
{
    public const string SectionName = "ShortLinks";

    /// <summary>Public address of this service. Short URLs are built from it, not from the Host header.</summary>
    [Required]
    public Uri? PublicBaseUrl { get; set; }

    [Range(1, int.MaxValue)]
    public int RequestsPerMinute { get; set; } = 60;

    [Range(1, 100)]
    public int RecentClicks { get; set; } = 10;

    /// <summary>How long a redirect may wait for its click to be recorded.</summary>
    [Range(typeof(TimeSpan), "00:00:00.001", "00:00:30")]
    public TimeSpan ClickTimeout { get; set; } = TimeSpan.FromSeconds(2);
}
