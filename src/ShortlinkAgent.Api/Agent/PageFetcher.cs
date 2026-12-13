using System.Net;
using System.Net.Http.Headers;
using System.Text;
using Microsoft.Extensions.Options;
using ShortlinkAgent.Links;

namespace ShortlinkAgent.Agent;

/// <summary>
/// The fetch_page_summary tool. Checks every address with the URL guard, including each redirect, connects only to
/// public addresses (see <see cref="SafeHttpHandler"/>), stops after a few seconds and reads only the first part of the
/// page.
/// </summary>
public sealed partial class PageFetcher : IPageFetcher, IDisposable
{
    public const string RefusedPrefix = "Refused: ";
    public const int MaxTextLength = 1500;

    private readonly HttpClient _http;
    private readonly IUrlGuard _guard;
    private readonly AgentOptions _options;
    private readonly ILogger<PageFetcher> _logger;

    public PageFetcher(HttpMessageHandler handler, IUrlGuard guard, IOptions<AgentOptions> options, ILogger<PageFetcher> logger)
    {
        _http = new HttpClient(handler) { Timeout = Timeout.InfiniteTimeSpan };
        _http.DefaultRequestHeaders.UserAgent.ParseAdd("ShortlinkAgentReviewer/1.0 (+https://github.com/jameymcelveen/shortlink-agent)");
        _http.DefaultRequestHeaders.Accept.ParseAdd("text/html,text/plain;q=0.9,*/*;q=0.1");
        _guard = guard;
        _options = options.Value;
        _logger = logger;
    }

    public void Dispose() => _http.Dispose();

    public async Task<Result<PageSummary>> FetchAsync(Uri url, CancellationToken cancellationToken)
    {
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        timeout.CancelAfter(_options.FetchTimeout);
        try
        {
            return await FollowAsync(url, timeout.Token);
        }
        catch (HttpRequestException exception) when (exception.InnerException is UnsafeAddressException unsafeAddress)
        {
            LogRefused(url.IdnHost);
            return Result.Failure<PageSummary>(RefusedPrefix + unsafeAddress.Message);
        }
        catch (HttpRequestException exception)
        {
            LogUnreachable(exception, url.IdnHost);
            return Result.Failure<PageSummary>("The page could not be reached.");
        }
        catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
        {
            return Result.Failure<PageSummary>("The page took too long to answer.");
        }
    }

    private async Task<Result<PageSummary>> FollowAsync(Uri url, CancellationToken cancellationToken)
    {
        var current = url;
        for (var redirects = 0; ; redirects++)
        {
            var check = _guard.Check(current.OriginalString);
            if (!check.IsSuccess)
            {
                LogRefused(current.IdnHost);
                return Result.Failure<PageSummary>(RefusedPrefix + check.Error);
            }

            current = check.Value;
            using var request = new HttpRequestMessage(HttpMethod.Get, current);
            using var response = await _http.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, cancellationToken);
            if (IsRedirect(response.StatusCode) && response.Headers.Location is { } location)
            {
                if (redirects >= _options.FetchMaxRedirects)
                {
                    return Result.Failure<PageSummary>("The page redirected too many times.");
                }

                current = new Uri(current, location);
                continue;
            }

            if (!response.IsSuccessStatusCode)
            {
                return Result.Failure<PageSummary>($"The page answered with status {(int)response.StatusCode}.");
            }

            return Result.Success(await SummarizeAsync(current, response, redirects, cancellationToken));
        }
    }

    private async Task<PageSummary> SummarizeAsync(
        Uri url,
        HttpResponseMessage response,
        int redirects,
        CancellationToken cancellationToken)
    {
        var contentType = response.Content.Headers.ContentType;
        var mediaType = contentType?.MediaType ?? "unknown";
        string? title = null;
        var text = string.Empty;
        if (IsText(mediaType))
        {
            var body = await ReadCappedAsync(response.Content, contentType, cancellationToken);
            (title, text) = mediaType.Contains("html", StringComparison.OrdinalIgnoreCase)
                ? PageText.Extract(body, MaxTextLength)
                : (null, PageText.Clean(body, MaxTextLength));
        }

        return new PageSummary(url, url.IdnHost, (int)response.StatusCode, mediaType, title, text, redirects);
    }

    private async Task<string> ReadCappedAsync(HttpContent content, MediaTypeHeaderValue? type, CancellationToken cancellationToken)
    {
        await using var stream = await content.ReadAsStreamAsync(cancellationToken);
        var buffer = new byte[_options.FetchMaxBytes];
        var total = 0;
        int read;
        while (total < buffer.Length && (read = await stream.ReadAsync(buffer.AsMemory(total), cancellationToken)) > 0)
        {
            total += read;
        }

        return EncodingOf(type).GetString(buffer, 0, total);
    }

    private static Encoding EncodingOf(MediaTypeHeaderValue? type)
    {
        try
        {
            return type?.CharSet is { Length: > 0 } charSet ? Encoding.GetEncoding(charSet.Trim('"')) : Encoding.UTF8;
        }
        catch (ArgumentException)
        {
            return Encoding.UTF8;
        }
    }

    private static bool IsText(string mediaType) =>
        mediaType.StartsWith("text/", StringComparison.OrdinalIgnoreCase)
        || mediaType.Equals("application/xhtml+xml", StringComparison.OrdinalIgnoreCase);

    private static bool IsRedirect(HttpStatusCode status) => status is HttpStatusCode.MovedPermanently
        or HttpStatusCode.Found
        or HttpStatusCode.SeeOther
        or HttpStatusCode.TemporaryRedirect
        or HttpStatusCode.PermanentRedirect;

    [LoggerMessage(LogLevel.Warning, "Refused to fetch a page on {Host}")]
    private partial void LogRefused(string host);

    [LoggerMessage(LogLevel.Information, "Could not reach a page on {Host}")]
    private partial void LogUnreachable(Exception exception, string host);
}
