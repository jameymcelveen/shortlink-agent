using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace ShortlinkAgent.Mcp;

/// <summary>
/// Calls the public HTTP API. The server holds no database and no model of its own, so every tool call
/// meets the same rate limits, URL guard, SSRF guard and daily model cap as any other caller.
/// </summary>
public sealed class ShortlinkApiClient(HttpClient http) : IShortlinkApi
{
    public Task<ApiAnswer> CreateAsync(string url, bool review, CancellationToken cancellationToken) =>
        SendAsync(new HttpRequestMessage(HttpMethod.Post, new Uri("links", UriKind.Relative))
        {
            Content = JsonContent.Create(new { url, review }),
        }, cancellationToken);

    public Task<ApiAnswer> GetLinkAsync(string code, CancellationToken cancellationToken) =>
        GetAsync($"links/{code}", cancellationToken);

    public Task<ApiAnswer> GetStatsAsync(string code, CancellationToken cancellationToken) =>
        GetAsync($"links/{code}/stats", cancellationToken);

    public Task<ApiAnswer> GetReviewAsync(string code, CancellationToken cancellationToken) =>
        GetAsync($"links/{code}/review", cancellationToken);

    private Task<ApiAnswer> GetAsync(string path, CancellationToken cancellationToken) =>
        SendAsync(new HttpRequestMessage(HttpMethod.Get, new Uri(path, UriKind.Relative)), cancellationToken);

    private async Task<ApiAnswer> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
    {
        using (request)
        {
            try
            {
                using var response = await http.SendAsync(request, cancellationToken);
                var text = await response.Content.ReadAsStringAsync(cancellationToken);
                return new ApiAnswer((int)response.StatusCode, Parse(text), response.Headers.RetryAfter?.Delta);
            }
            catch (Exception exception) when (exception is HttpRequestException
                || (exception is TaskCanceledException && !cancellationToken.IsCancellationRequested))
            {
                return ApiAnswer.Unreachable;
            }
        }
    }

    private static JsonNode? Parse(string text)
    {
        if (string.IsNullOrWhiteSpace(text))
        {
            return null;
        }

        try
        {
            return JsonNode.Parse(text);
        }
        catch (JsonException)
        {
            return null;
        }
    }
}
