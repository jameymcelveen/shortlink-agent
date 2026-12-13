using System.Threading.RateLimiting;
using Microsoft.Extensions.Options;
using ShortlinkAgent.Agent;

namespace ShortlinkAgent.Api;

/// <summary>
/// A second, tighter limit for links that ask for an agent review, since each review costs model calls. It sits on
/// top of the per-address limit for every request.
/// </summary>
public sealed class ReviewRateLimit : IDisposable
{
    private readonly PartitionedRateLimiter<string> _limiter;

    public ReviewRateLimit(IOptions<AgentOptions> options)
    {
        var permits = options.Value.ReviewsPerMinute;
        _limiter = PartitionedRateLimiter.Create<string, string>(address => RateLimitPartition.GetFixedWindowLimiter(
            address,
            _ => new FixedWindowRateLimiterOptions { PermitLimit = permits, Window = TimeSpan.FromMinutes(1) }));
    }

    /// <summary>Returns null when the review may go ahead, or how long to wait.</summary>
    public TimeSpan? TryAcquire(HttpContext context)
    {
        using var lease = _limiter.AttemptAcquire(context.Connection.RemoteIpAddress?.ToString() ?? "unknown");
        if (lease.IsAcquired)
        {
            return null;
        }

        return lease.TryGetMetadata(MetadataName.RetryAfter, out var retryAfter) ? retryAfter : TimeSpan.FromMinutes(1);
    }

    public void Dispose() => _limiter.Dispose();
}
