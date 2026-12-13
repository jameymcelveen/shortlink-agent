using System.Text.Json;
using Microsoft.Azure.Cosmos;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Microsoft.Extensions.Options;
using ShortlinkAgent.Clicks;
using ShortlinkAgent.Links;

namespace ShortlinkAgent.Data;

public static class StorageServices
{
    /// <summary>Links in SQL Server, clicks in Cosmos DB, and a health check for each.</summary>
    public static IServiceCollection AddStorage(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddDbContext<LinksDbContext>(options => options.UseSqlServer(
            configuration.GetConnectionString("Links"),
            sql => sql.EnableRetryOnFailure()));
        services.AddScoped<ILinkStore, SqlLinkStore>();

        services.AddOptions<CosmosOptions>().BindConfiguration(CosmosOptions.SectionName).ValidateDataAnnotations();
        services.AddSingleton(CreateCosmosClient);
        services.AddSingleton(provider =>
        {
            var options = provider.GetRequiredService<IOptions<CosmosOptions>>().Value;
            return provider.GetRequiredService<CosmosClient>().GetContainer(options.DatabaseName, options.ContainerName);
        });
        services.AddSingleton<IClickStore, CosmosClickStore>();

        services.AddSingleton<StorageReadiness>();
        services.AddHostedService<StorageInitializer>();
        services.AddHealthChecks()
            .AddCheck<StorageReadyHealthCheck>("storage-setup")
            .AddCheck<LinksDatabaseHealthCheck>("sql")
            .AddCheck<CosmosHealthCheck>("cosmos", HealthStatus.Degraded); // redirects still work without it
        return services;
    }

    private static CosmosClient CreateCosmosClient(IServiceProvider provider)
    {
        var options = provider.GetRequiredService<IOptions<CosmosOptions>>().Value;
        var client = new CosmosClientOptions
        {
            UseSystemTextJsonSerializerWithOptions = new JsonSerializerOptions(JsonSerializerDefaults.Web),
        };
        if (options.IsEmulator)
        {
            client.ConnectionMode = ConnectionMode.Gateway;
            client.LimitToEndpoint = true;
        }

        return new CosmosClient(options.ConnectionString, client);
    }
}
