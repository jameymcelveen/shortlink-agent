using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace ShortlinkAgent.Data;

/// <summary>Unhealthy until the startup database setup has finished.</summary>
public sealed class StorageReadyHealthCheck : IHealthCheck
{
    private readonly StorageReadiness _readiness;

    public StorageReadyHealthCheck(StorageReadiness readiness) => _readiness = readiness;

    public Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext context, CancellationToken cancellationToken = default) =>
        Task.FromResult(_readiness.IsReady
            ? HealthCheckResult.Healthy()
            : new HealthCheckResult(context.Registration.FailureStatus, "Still setting up the databases."));
}
