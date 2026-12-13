using Microsoft.Azure.Cosmos;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using ShortlinkAgent.Clicks;
using ShortlinkAgent.Links;

namespace ShortlinkAgent.Data;

/// <summary>
/// Creates both databases at startup. Fine for a demo. In production this is its own release step.
/// It runs in the background and retries, so a paused or slow database delays readiness instead of stopping the app
/// from listening or crashing it. /health reports unhealthy until it is done.
/// </summary>
public sealed partial class StorageInitializer : BackgroundService
{
    private static readonly TimeSpan _firstDelay = TimeSpan.FromSeconds(2);
    private static readonly TimeSpan _longestDelay = TimeSpan.FromSeconds(30);

    private readonly IServiceScopeFactory _scopes;
    private readonly CosmosClient _cosmos;
    private readonly CosmosOptions _options;
    private readonly StorageReadiness _readiness;
    private readonly TimeProvider _time;
    private readonly ILogger<StorageInitializer> _logger;

    public StorageInitializer(
        IServiceScopeFactory scopes,
        CosmosClient cosmos,
        IOptions<CosmosOptions> options,
        StorageReadiness readiness,
        TimeProvider time,
        ILogger<StorageInitializer> logger)
    {
        _scopes = scopes;
        _cosmos = cosmos;
        _options = options.Value;
        _readiness = readiness;
        _time = time;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        // Let the host finish starting, so the app listens while the databases wake up.
        await Task.Yield();

        var delay = _firstDelay;
        for (var attempt = 1; !stoppingToken.IsCancellationRequested; attempt++)
        {
            try
            {
                await InitializeAsync(stoppingToken);
                _readiness.MarkReady();
                LogReady(attempt);
                return;
            }
            catch (Exception exception) when (exception is not OperationCanceledException || !stoppingToken.IsCancellationRequested)
            {
                LogRetry(exception, attempt, delay);
            }

            try
            {
                await Task.Delay(delay, _time, stoppingToken);
            }
            catch (OperationCanceledException)
            {
                return;
            }

            delay = TimeSpan.FromTicks(Math.Min(delay.Ticks * 2, _longestDelay.Ticks));
        }
    }

    private async Task InitializeAsync(CancellationToken cancellationToken)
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

    [LoggerMessage(LogLevel.Information, "Databases ready after {Attempts} attempt(s)")]
    private partial void LogReady(int attempts);

    [LoggerMessage(LogLevel.Warning, "Database setup attempt {Attempt} failed. Trying again in {Delay}")]
    private partial void LogRetry(Exception exception, int attempt, TimeSpan delay);
}
