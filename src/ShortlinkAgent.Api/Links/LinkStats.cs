namespace ShortlinkAgent.Links;

public sealed record LinkStats(string Code, long ClickCount, IReadOnlyList<DateTimeOffset> RecentClicks);
