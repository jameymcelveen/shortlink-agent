using System.Diagnostics;

namespace ShortlinkAgent.Api;

/// <summary>
/// Picks the correlation ID that QikLog folds a request's lines under. The browser's x-correlation-id wins, so its
/// own line and the API's lines land in one card. Without one, the visitor's session cookie keeps their requests
/// together. Failing both, the request's trace ID (or a new GUID) is used and stored in the cookie.
/// </summary>
public static class CorrelationIds
{
    /// <summary>A session cookie, only set while live logs are on. It holds nothing but the ID.</summary>
    public const string CookieName = "qiklog-correlation";

    /// <summary>The ID to use, and whether to store it in the session cookie.</summary>
    public static (string Id, bool SetCookie) Choose(string? header, string? cookie, Func<string> newId)
    {
        ArgumentNullException.ThrowIfNull(newId);
        var hasCookie = cookie is not null && QikLogOptions.IsCorrelationId(cookie);
        if (header is not null && QikLogOptions.IsCorrelationId(header))
        {
            return (header, false);
        }

        return hasCookie ? (cookie!, false) : (newId(), true);
    }

    /// <summary>The current trace ID when ASP.NET Core started an Activity, otherwise a new GUID.</summary>
    public static string NewId() => Activity.Current?.TraceId.ToHexString() ?? Guid.NewGuid().ToString("N");
}
