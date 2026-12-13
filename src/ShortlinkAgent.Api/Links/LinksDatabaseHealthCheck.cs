using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace ShortlinkAgent.Links;

public sealed class LinksDatabaseHealthCheck : IHealthCheck
{
    private readonly LinksDbContext _db;

    public LinksDatabaseHealthCheck(LinksDbContext db) => _db = db;

    public async Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext context, CancellationToken cancellationToken = default) =>
        await _db.Database.CanConnectAsync(cancellationToken)
            ? HealthCheckResult.Healthy()
            : new HealthCheckResult(context.Registration.FailureStatus, "Cannot connect to SQL Server.");
}
