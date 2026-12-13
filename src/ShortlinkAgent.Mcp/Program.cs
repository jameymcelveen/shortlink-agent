using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using ShortlinkAgent.Mcp;

// An MCP server over stdio. An MCP client (Claude Code, Claude Desktop) starts it and talks
// JSON-RPC on stdin and stdout, so every log line goes to stderr instead.
var builder = Host.CreateApplicationBuilder(new HostApplicationBuilderSettings
{
    Args = args,
    ContentRootPath = AppContext.BaseDirectory,
});
builder.Logging.AddConsole(console => console.LogToStandardErrorThreshold = LogLevel.Trace);

var settings = ShortlinkApiOptions.FromConfiguration(builder.Configuration);
var problem = settings.Validate();
if (problem is not null)
{
    await Console.Error.WriteLineAsync(problem);
    return 2;
}

builder.Services
    .AddShortlinkMcp(new HttpClient { BaseAddress = settings.BaseAddress, Timeout = TimeSpan.FromSeconds(60) })
    .WithStdioServerTransport();

await builder.Build().RunAsync();
return 0;
