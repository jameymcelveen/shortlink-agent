using System.Net;
using System.Net.Http.Json;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using ShortlinkAgent.Api;

namespace ShortlinkAgent.Scenarios;

/// <summary>QikLog live logs stay off unless a link is set, and then let the web app send its correlation ID.</summary>
public sealed class LiveLogsTests : IDisposable
{
    // Not a real link. ApiDriver turns every QikLog level to None, so nothing is sent to it.
    private const string _testLink = "https://qiklog.com/l/examplelink";

    private readonly ApiDriver _api = new();

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    public void Dispose() => _api.Dispose();

    [Fact]
    public async Task Without_a_link_nothing_is_added()
    {
        var preflight = await PreflightAsync();

        Assert.DoesNotContain(_api.Services.GetServices<ILoggerProvider>(), IsQikLog);
        Assert.DoesNotContain(QikLogOptions.CorrelationHeader, AllowedHeaders(preflight), StringComparer.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task With_a_link_lines_go_to_QikLog_and_the_browser_may_send_its_correlation_id()
    {
        _api.QikLogLink = _testLink;

        var preflight = await PreflightAsync();

        Assert.Contains(_api.Services.GetServices<ILoggerProvider>(), IsQikLog);
        Assert.Contains(QikLogOptions.CorrelationHeader, AllowedHeaders(preflight), StringComparer.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task A_request_with_a_correlation_id_is_served_as_usual()
    {
        _api.QikLogLink = _testLink;
        using var request = new HttpRequestMessage(HttpMethod.Get, "/health");
        request.Headers.Add(QikLogOptions.CorrelationHeader, "test-correlation-1");

        var response = await _api.Client.SendAsync(request, Token);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public void A_link_to_anywhere_else_stops_the_API_from_starting()
    {
        _api.QikLogLink = "https://internal.example/l/examplelink";

        Assert.ThrowsAny<Exception>(() => _api.Client);
    }

    [Fact]
    public async Task The_web_app_gets_the_link_while_live_logs_are_on()
    {
        _api.QikLogLink = _testLink;

        var response = await _api.Client.GetAsync("/live-logs", Token);
        var body = await response.Content.ReadFromJsonAsync<LiveLogLink>(Token);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(_testLink, body?.Link);
        Assert.True(response.Headers.CacheControl?.NoStore);
    }

    [Fact]
    public async Task The_link_endpoint_is_not_found_while_live_logs_are_off()
    {
        var response = await _api.Client.GetAsync("/live-logs", Token);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.True(response.Headers.CacheControl?.NoStore);
    }

    [Fact]
    public void Startup_says_live_logs_are_on_without_logging_the_link()
    {
        _api.QikLogLink = _testLink;
        _ = _api.Client;

        Assert.Contains("QikLog live logs are on", _api.Logs.Lines);
        Assert.DoesNotContain(_api.Logs.Lines, line => line.Contains("qiklog.com/l/", StringComparison.OrdinalIgnoreCase));
    }

    [Fact]
    public void Startup_says_live_logs_are_off()
    {
        _ = _api.Client;

        Assert.Contains("QikLog live logs are off", _api.Logs.Lines);
    }

    [Fact]
    public void Production_keeps_SQL_out_of_the_link_and_development_does_not()
    {
        const string sqlLevel = "Logging:QikLog:LogLevel:Microsoft.EntityFrameworkCore.Database.Command";
        _ = _api.Client;
        var root = _api.Services.GetRequiredService<IHostEnvironment>().ContentRootPath;

        var development = new ConfigurationBuilder().SetBasePath(root).AddJsonFile("appsettings.json").Build();
        var production = new ConfigurationBuilder().SetBasePath(root)
            .AddJsonFile("appsettings.json").AddJsonFile("appsettings.Production.json").Build();

        Assert.Equal("Information", development[sqlLevel]);
        Assert.Equal("Warning", production[sqlLevel]);
    }

    [Fact]
    public async Task A_request_without_an_id_gets_one_in_scope_and_in_the_response()
    {
        _api.QikLogLink = _testLink;

        var response = await _api.Client.PostAsJsonAsync("/links", new { url = "https://example.com/" }, Token);

        var id = Assert.Single(response.Headers.GetValues(QikLogOptions.CorrelationHeader));
        Assert.True(QikLogOptions.IsCorrelationId(id));
        Assert.Equal(id, CreatedLinkLine().CorrelationId);
        Assert.Contains(response.Headers.GetValues("Set-Cookie"), cookie => cookie.StartsWith($"{CorrelationIds.CookieName}={id}", StringComparison.Ordinal));
    }

    [Fact]
    public async Task A_valid_browser_id_is_kept()
    {
        _api.QikLogLink = _testLink;

        var response = await PostWithIdAsync("01M9SQ9D3R89FH4VKC5N7X72T9");

        Assert.Equal("01M9SQ9D3R89FH4VKC5N7X72T9", Assert.Single(response.Headers.GetValues(QikLogOptions.CorrelationHeader)));
        Assert.Equal("01M9SQ9D3R89FH4VKC5N7X72T9", CreatedLinkLine().CorrelationId);
    }

    [Fact]
    public async Task An_id_with_a_colon_is_replaced()
    {
        _api.QikLogLink = _testLink;

        var response = await PostWithIdAsync("trace:123");

        var id = Assert.Single(response.Headers.GetValues(QikLogOptions.CorrelationHeader));
        Assert.NotEqual("trace:123", id);
        Assert.True(QikLogOptions.IsCorrelationId(id));
        Assert.Equal(id, CreatedLinkLine().CorrelationId);
    }

    [Fact]
    public async Task The_session_cookie_keeps_a_visitors_requests_together()
    {
        _api.QikLogLink = _testLink;
        using var request = new HttpRequestMessage(HttpMethod.Get, "/health");
        request.Headers.Add("Cookie", $"{CorrelationIds.CookieName}=session-id-1");

        var response = await _api.Client.SendAsync(request, Token);

        Assert.Equal("session-id-1", Assert.Single(response.Headers.GetValues(QikLogOptions.CorrelationHeader)));
        Assert.False(response.Headers.Contains("Set-Cookie"));
    }

    [Fact]
    public async Task Without_a_link_no_id_header_or_cookie_is_added()
    {
        var response = await _api.Client.GetAsync("/health", Token);

        Assert.False(response.Headers.Contains(QikLogOptions.CorrelationHeader));
        Assert.False(response.Headers.Contains("Set-Cookie"));
    }

    private async Task<HttpResponseMessage> PostWithIdAsync(string id)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, "/links")
        {
            Content = JsonContent.Create(new { url = "https://example.com/" }),
        };
        request.Headers.TryAddWithoutValidation(QikLogOptions.CorrelationHeader, id);
        return await _api.Client.SendAsync(request, Token);
    }

    private CapturedLine CreatedLinkLine() =>
        Assert.Single(_api.Logs.Entries, entry => entry.Message.StartsWith("Created link", StringComparison.Ordinal));

    private static bool IsQikLog(ILoggerProvider provider) =>
        provider.GetType().Namespace?.StartsWith("QikLog", StringComparison.Ordinal) == true;

    private async Task<HttpResponseMessage> PreflightAsync()
    {
        using var request = new HttpRequestMessage(HttpMethod.Options, "/links");
        request.Headers.Add("Origin", ApiDriver.WebOrigin);
        request.Headers.Add("Access-Control-Request-Method", "POST");
        request.Headers.Add("Access-Control-Request-Headers", $"content-type,{QikLogOptions.CorrelationHeader}");
        return await _api.Client.SendAsync(request, Token);
    }

    private static IEnumerable<string> AllowedHeaders(HttpResponseMessage response) =>
        response.Headers.TryGetValues("Access-Control-Allow-Headers", out var values)
            ? values.SelectMany(value => value.Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries))
            : [];
}
