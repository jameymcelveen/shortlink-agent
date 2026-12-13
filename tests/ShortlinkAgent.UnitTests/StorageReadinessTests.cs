using Microsoft.Extensions.Diagnostics.HealthChecks;
using ShortlinkAgent.Data;

namespace ShortlinkAgent.UnitTests;

public sealed class StorageReadinessTests
{
    [Fact]
    public async Task Health_is_unhealthy_until_the_databases_are_set_up()
    {
        var readiness = new StorageReadiness();
        var check = new StorageReadyHealthCheck(readiness);
        var context = new HealthCheckContext
        {
            Registration = new HealthCheckRegistration("storage-setup", check, HealthStatus.Unhealthy, tags: null),
        };

        var before = await check.CheckHealthAsync(context, TestContext.Current.CancellationToken);
        readiness.MarkReady();
        var after = await check.CheckHealthAsync(context, TestContext.Current.CancellationToken);

        Assert.Equal(HealthStatus.Unhealthy, before.Status);
        Assert.Equal(HealthStatus.Healthy, after.Status);
    }

    [Fact]
    public async Task Waiting_finishes_once_ready()
    {
        var readiness = new StorageReadiness();
        var wait = readiness.WaitAsync(TestContext.Current.CancellationToken);

        Assert.False(wait.IsCompleted);
        readiness.MarkReady();
        await wait;
        Assert.True(readiness.IsReady);
    }
}
