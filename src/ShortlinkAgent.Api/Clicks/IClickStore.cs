namespace ShortlinkAgent.Clicks;

public interface IClickStore
{
    Task RecordAsync(ClickEvent click, CancellationToken cancellationToken);

    /// <summary>Returns the total and the newest clicks, newest first.</summary>
    Task<ClickSummary> GetSummaryAsync(string code, int recentLimit, CancellationToken cancellationToken);
}
