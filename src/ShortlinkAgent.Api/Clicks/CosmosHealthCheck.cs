using Microsoft.Azure.Cosmos;
using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace ShortlinkAgent.Clicks;

public sealed class CosmosHealthCheck : IHealthCheck
{
    private readonly Container _clicks;

    public CosmosHealthCheck(Container clicks) => _clicks = clicks;

    public async Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext context, CancellationToken cancellationToken = default)
    {
        await _clicks.ReadContainerAsync(cancellationToken: cancellationToken);
        return HealthCheckResult.Healthy();
    }
}
