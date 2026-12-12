using Microsoft.Azure.Cosmos;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using ShortlinkAgent.Clicks;
using ShortlinkAgent.Links;

namespace ShortlinkAgent.Data;

/// <summary>Creates both databases at startup. Fine for a demo. In production this is its own release step.</summary>
public sealed class StorageInitializer : IHostedService
{
    private readonly IServiceScopeFactory _scopes;
    private readonly CosmosClient _cosmos;
    private readonly CosmosOptions _options;

    public StorageInitializer(IServiceScopeFactory scopes, CosmosClient cosmos, IOptions<CosmosOptions> options)
    {
        _scopes = scopes;
        _cosmos = cosmos;
        _options = options.Value;
    }

    public async Task StartAsync(CancellationToken cancellationToken)
    {
        await using var scope = _scopes.CreateAsyncScope();
        await scope.ServiceProvider.GetRequiredService<LinksDbContext>().Database.MigrateAsync(cancellationToken);

        Database database = await _cosmos.CreateDatabaseIfNotExistsAsync(
            _options.DatabaseName,
            cancellationToken: cancellationToken);
        await database.CreateContainerIfNotExistsAsync(
            _options.ContainerName,
            partitionKeyPath: "/code",
            cancellationToken: cancellationToken);
    }

    public Task StopAsync(CancellationToken cancellationToken) => Task.CompletedTask;
}
