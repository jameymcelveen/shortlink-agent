using System.Globalization;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using ShortlinkAgent.Agent;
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

    /// <summary>Agent reviews one address may ask for in a minute.</summary>
    public int ReviewsPerMinute { get; set; } = 1000;

    /// <summary>A QikLog log link, to run the API with live logs on. Null leaves them off, as in Azure.</summary>
    public string? QikLogLink { get; set; }

    /// <summary>Every line the API logs while it runs.</summary>
    public CapturedLogs Logs { get; } = new();

    public InMemoryLinkStore Links { get; } = new();

    public ScriptedChatModel Model { get; } = new();

    public CannedPageFetcher Pages { get; } = new();

    public ManualTimeProvider Clock { get; } = new();

    /// <summary>The running API's services, for steps that use a part of it directly.</summary>
    public IServiceProvider Services => (_factory ?? throw new InvalidOperationException("The API has not started.")).Services;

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
            host.UseSetting("QikLog:Link", QikLogLink);
            // A test link is not real. Send it nothing, whatever the levels in appsettings say.
            host.UseSetting("Logging:QikLog:LogLevel:Default", "None");
            host.UseSetting("Logging:QikLog:LogLevel:Microsoft", "None");
            host.UseSetting("Logging:QikLog:LogLevel:Microsoft.EntityFrameworkCore.Database.Command", "None");
            host.UseSetting("AzureOpenAI:Endpoint", "https://model.example/");
            host.UseSetting("AzureOpenAI:ReviewsPerMinute", ReviewsPerMinute.ToString(CultureInfo.InvariantCulture));
            host.ConfigureTestServices(services =>
            {
                services.RemoveAll<IHostedService>();
                services.AddSingleton<ILoggerProvider>(Logs);
                services.RemoveAll<ILinkStore>();
                services.RemoveAll<IClickStore>();
                services.AddSingleton<ILinkStore>(Links);
                services.AddSingleton<IClickStore, InMemoryClickStore>();
                services.RemoveAll<IChatModel>();
                services.RemoveAll<IPageFetcher>();
                services.RemoveAll<TimeProvider>();
                services.AddSingleton<IChatModel>(Model);
                services.AddSingleton<IPageFetcher>(Pages);
                services.AddSingleton<TimeProvider>(Clock);
                services.Configure<HealthCheckServiceOptions>(health => health.Registrations.Clear());
            });
        });
        return _factory.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
    }
}
