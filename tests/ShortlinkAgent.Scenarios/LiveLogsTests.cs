using System.Net;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using ShortlinkAgent.Api;

namespace ShortlinkAgent.Scenarios;

/// <summary>QikLog live logs stay off unless a link is set, and then let the web app send its correlation ID.</summary>
public sealed class LiveLogsTests : IDisposable
{
    // Not a real link. Nothing in these tests writes a line at the levels QikLog sends, so nothing is sent.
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
