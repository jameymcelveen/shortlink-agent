using Microsoft.Azure.Cosmos;

namespace ShortlinkAgent.Clicks;

/// <summary>Stores clicks partitioned by code, so every query for one link reads a single partition.</summary>
public sealed class CosmosClickStore : IClickStore
{
    private readonly Container _clicks;

    public CosmosClickStore(Container clicks) => _clicks = clicks;

    public Task RecordAsync(ClickEvent click, CancellationToken cancellationToken) =>
        _clicks.CreateItemAsync(click, new PartitionKey(click.Code), cancellationToken: cancellationToken);

    public async Task<ClickSummary> GetSummaryAsync(string code, int recentLimit, CancellationToken cancellationToken)
    {
        var counts = await QueryAsync<long>(new QueryDefinition("SELECT VALUE COUNT(1) FROM c"), code, cancellationToken);
        var recent = await QueryAsync<DateTimeOffset>(
            new QueryDefinition("SELECT VALUE c.at FROM c ORDER BY c.at DESC OFFSET 0 LIMIT @limit")
                .WithParameter("@limit", recentLimit),
            code,
            cancellationToken);
        return new ClickSummary(counts.Sum(), recent);
    }

    private async Task<List<T>> QueryAsync<T>(QueryDefinition query, string code, CancellationToken cancellationToken)
    {
        var options = new QueryRequestOptions { PartitionKey = new PartitionKey(code) };
        using var pages = _clicks.GetItemQueryIterator<T>(query, requestOptions: options);
        var items = new List<T>();
        while (pages.HasMoreResults)
        {
            items.AddRange(await pages.ReadNextAsync(cancellationToken));
        }

        return items;
    }
}
