namespace ShortlinkAgent.Clicks;

public sealed record ClickSummary(long Count, IReadOnlyList<DateTimeOffset> Recent);
