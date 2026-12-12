namespace ShortlinkAgent.Clicks;

/// <summary>One visit to a link. Holds nothing about the visitor.</summary>
public sealed record ClickEvent(string Id, string Code, DateTimeOffset At);
