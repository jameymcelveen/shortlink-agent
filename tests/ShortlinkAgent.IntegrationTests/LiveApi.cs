using System.Net.Sockets;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Azure.Cosmos;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using ShortlinkAgent.Data;
using ShortlinkAgent.Links;

namespace ShortlinkAgent.IntegrationTests;

/// <summary>
/// Runs the API against the SQL Server and Cosmos emulator from docker-compose.yml, in databases of its own that
/// are dropped at the end. Tests are skipped when the databases are not running, unless REQUIRE_DATABASES is true.
/// </summary>
public sealed class LiveApi : IAsyncLifetime
{
    // The emulator's key is fixed and published by Microsoft.
    private const string _emulatorKey =
        "C2y6yDjf5/R+ob0N8A7Cgv30VRDJIWEHLM+4QDU5DE2nQ9nDuVTqobD4b8mGGyPMbIZnqyMsEcaGQy67XIw/Jw==";

    private readonly string _databaseName = $"shortlinks_test_{Guid.NewGuid():N}";
    private WebApplicationFactory<Program>? _factory;

    public WebApplicationFactory<Program> Factory
    {
        get
        {
            Assert.SkipWhen(_factory is null, "Databases are not running. Start them with: docker compose up -d --wait sql cosmos");
            return _factory;
        }
    }

    public async ValueTask InitializeAsync()
    {
        var required = Environment.GetEnvironmentVariable("REQUIRE_DATABASES") == "true";
        if (!required && !(await IsListeningAsync(1433) && await IsListeningAsync(8081)))
        {
            return;
        }

        var password = Environment.GetEnvironmentVariable("MSSQL_SA_PASSWORD") is { Length: > 0 } custom
            ? custom
            : "LocalOnly_Passw0rd1";
        _factory = new WebApplicationFactory<Program>().WithWebHostBuilder(host =>
        {
            host.UseSetting(
                "ConnectionStrings:Links",
                $"Server=127.0.0.1,1433;Database={_databaseName};User Id=sa;Password={password};TrustServerCertificate=True");
            host.UseSetting("Cosmos:ConnectionString", $"AccountEndpoint=http://127.0.0.1:8081/;AccountKey={_emulatorKey}");
            host.UseSetting("Cosmos:DatabaseName", _databaseName);
            host.UseSetting("Cosmos:IsEmulator", "true");
        });

        // Starting the server runs the migration and creates the Cosmos container in the background.
        _factory.StartServer();
        await _factory.Services.GetRequiredService<StorageReadiness>()
            .WaitAsync(TestContext.Current.CancellationToken)
            .WaitAsync(TimeSpan.FromMinutes(2), TestContext.Current.CancellationToken);
    }

    public async ValueTask DisposeAsync()
    {
        if (_factory is null)
        {
            return;
        }

        await using (var scope = _factory.Services.CreateAsyncScope())
        {
            await scope.ServiceProvider.GetRequiredService<LinksDbContext>().Database.EnsureDeletedAsync();
            await scope.ServiceProvider.GetRequiredService<CosmosClient>().GetDatabase(_databaseName).DeleteAsync();
        }

        await _factory.DisposeAsync();
    }

    private static async Task<bool> IsListeningAsync(int port)
    {
        try
        {
            using var client = new TcpClient();
            await client.ConnectAsync("127.0.0.1", port);
            return true;
        }
        catch (SocketException)
        {
            return false;
        }
    }
}
