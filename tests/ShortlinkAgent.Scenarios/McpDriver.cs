using System.IO.Pipelines;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using ModelContextProtocol.Client;
using ModelContextProtocol.Protocol;
using ShortlinkAgent.Mcp;

namespace ShortlinkAgent.Scenarios;

/// <summary>
/// Runs the real MCP server in memory and talks to it with the SDK's own client over a pair of pipes,
/// the same JSON-RPC that Claude Code sends over stdio. The server's tools call the in-memory API.
/// </summary>
public sealed class McpDriver(ApiDriver api) : IAsyncDisposable
{
    private IHost? _server;
    private McpClient? _client;

    public async Task<McpClient> ClientAsync()
    {
        if (_client is not null)
        {
            return _client;
        }

        var toServer = new Pipe();
        var toClient = new Pipe();
        var builder = Host.CreateEmptyApplicationBuilder(new HostApplicationBuilderSettings());
        builder.Services
            .AddShortlinkMcp(api.Client)
            .WithStreamServerTransport(toServer.Reader.AsStream(), toClient.Writer.AsStream());
        _server = builder.Build();
        await _server.StartAsync();

        _client = await McpClient.CreateAsync(new StreamClientTransport(toServer.Writer.AsStream(), toClient.Reader.AsStream()));
        return _client;
    }

    public async Task<CallToolResult> CallAsync(string tool, Dictionary<string, object?> arguments)
    {
        var client = await ClientAsync();
        return await client.CallToolAsync(tool, arguments);
    }

    public async ValueTask DisposeAsync()
    {
        if (_client is not null)
        {
            await _client.DisposeAsync();
        }

        if (_server is not null)
        {
            await _server.StopAsync();
            _server.Dispose();
        }
    }
}
