using System.Globalization;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Microsoft.Extensions.Hosting;
using ShortlinkAgent.Clicks;
using ShortlinkAgent.Links;

namespace ShortlinkAgent.Scenarios;

/// <summary>Runs the real API in memory for one scenario, with the two databases swapped for in-memory stores.</summary>
public sealed class ApiDriver : IDisposable
{
    private WebApplicationFactory<Program>? _factory;
    private HttpClient? _client;

    /// <summary>High by default so only the rate limit scenario meets the limit.</summary>
    public int RequestsPerMinute { get; set; } = 100_000;

    /// <summary>The one web app origin the API lets browsers call from.</summary>
    public const string WebOrigin = "https://agents-for-good.example";

    /// <summary>Set to read the visitor's address from a proxy header, as behind Cloudflare.</summary>
    public string? ClientAddressHeader { get; set; }

    public InMemoryLinkStore Links { get; } = new();

    public HttpClient Client => _client ??= Start();

    public void Dispose()
    {
        _client?.Dispose();
        _factory?.Dispose();
    }

    private HttpClient Start()
    {
        _factory = new WebApplicationFactory<Program>().WithWebHostBuilder(host =>
        {
            host.UseSetting("ShortLinks:PublicBaseUrl", "http://localhost");
            host.UseSetting("ShortLinks:WebOrigins:0", WebOrigin);
            host.UseSetting("ShortLinks:ClientAddressHeader", ClientAddressHeader);
            host.UseSetting("ShortLinks:RequestsPerMinute", RequestsPerMinute.ToString(CultureInfo.InvariantCulture));
            host.ConfigureTestServices(services =>
            {
                services.RemoveAll<IHostedService>();
                services.RemoveAll<ILinkStore>();
                services.RemoveAll<IClickStore>();
                services.AddSingleton<ILinkStore>(Links);
                services.AddSingleton<IClickStore, InMemoryClickStore>();
                services.Configure<HealthCheckServiceOptions>(health => health.Registrations.Clear());
            });
        });
        return _factory.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
    }
}
