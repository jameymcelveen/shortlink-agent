using Azure.Core;
using Azure.Identity;
using Microsoft.Extensions.Options;
using ShortlinkAgent.Links;

namespace ShortlinkAgent.Agent;

public static class AgentServices
{
    /// <summary>The review agent, its model, its one tool and its cost limits.</summary>
    public static IServiceCollection AddReviewAgent(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddOptions<AgentOptions>()
            .BindConfiguration(AgentOptions.SectionName)
            .ValidateDataAnnotations()
            .ValidateOnStart();
        services.AddSingleton<IModelCallBudget, DailyModelCallBudget>();
        services.AddSingleton<IHostResolver, DnsHostResolver>();
        services.AddSingleton(provider => new PageFetcher(
            SafeHttpHandler.Create(provider.GetRequiredService<IHostResolver>(), TimeSpan.FromSeconds(3)),
            provider.GetRequiredService<IUrlGuard>(),
            provider.GetRequiredService<IOptions<AgentOptions>>(),
            provider.GetRequiredService<ILogger<PageFetcher>>()));
        services.AddSingleton<IPageFetcher>(provider => provider.GetRequiredService<PageFetcher>());
        services.AddSingleton(_ => CreateCredential(configuration));
        services.AddSingleton<IChatModel>(provider =>
            provider.GetRequiredService<IOptions<AgentOptions>>().Value.IsConfigured
                ? new AzureOpenAIChatModel(
                    provider.GetRequiredService<IOptions<AgentOptions>>(),
                    provider.GetRequiredService<TokenCredential>())
                : new UnconfiguredChatModel());
        services.AddScoped<IReviewAgent, ReviewAgent>();
        return services;
    }

    /// <summary>
    /// In Azure, the app's user-assigned managed identity (its client id is in AZURE_CLIENT_ID). Anywhere else, the
    /// signed-in Azure CLI user, so evals run on a laptop after az login. No key is needed in either place.
    /// </summary>
    public static TokenCredential CreateCredential(IConfiguration configuration)
    {
        if (string.IsNullOrEmpty(configuration["IDENTITY_ENDPOINT"]))
        {
            return new AzureCliCredential();
        }

        var clientId = configuration["AZURE_CLIENT_ID"];
        return new ManagedIdentityCredential(string.IsNullOrEmpty(clientId)
            ? ManagedIdentityId.SystemAssigned
            : ManagedIdentityId.FromUserAssignedClientId(clientId));
    }
}
