using Microsoft.Extensions.DependencyInjection;

namespace ShortlinkAgent.Mcp;

public static class McpServices
{
    /// <summary>Registers the tools and the API client. The caller picks the transport (stdio in Program, a stream in tests).</summary>
    public static IMcpServerBuilder AddShortlinkMcp(this IServiceCollection services, HttpClient apiClient)
    {
        services.AddSingleton<IShortlinkApi>(new ShortlinkApiClient(apiClient));
        return services
            .AddMcpServer(server =>
            {
                server.ServerInfo = new() { Name = "shortlink-agent", Version = "1.0.0" };
                server.ServerInstructions = ServerGuidance.Instructions;
            })
            .WithTools<ShortlinkTools>();
    }
}
