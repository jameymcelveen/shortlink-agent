using System.Globalization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.Options;
using ShortlinkAgent.Links;

namespace ShortlinkAgent.Api;

public static class RateLimiting
{
    /// <summary>
    /// Limits each client IP address to a number of requests per minute. Behind a proxy, forwarded headers must be
    /// set up first, or every visitor shares the proxy's address.
    /// </summary>
    public static IServiceCollection AddPerAddressRateLimit(this IServiceCollection services) =>
        services.AddRateLimiter(limiter =>
        {
            limiter.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            limiter.OnRejected = WriteProblemAsync;
            limiter.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(PartitionByAddress);
        });

    private static RateLimitPartition<string> PartitionByAddress(HttpContext context)
    {
        var options = context.RequestServices.GetRequiredService<IOptions<ShortLinkOptions>>().Value;
        return RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = options.RequestsPerMinute,
                Window = TimeSpan.FromMinutes(1),
            });
    }

    private static async ValueTask WriteProblemAsync(OnRejectedContext rejected, CancellationToken cancellationToken)
    {
        var context = rejected.HttpContext;
        if (rejected.Lease.TryGetMetadata(MetadataName.RetryAfter, out var retryAfter))
        {
            context.Response.Headers.RetryAfter =
                Math.Ceiling(retryAfter.TotalSeconds).ToString(CultureInfo.InvariantCulture);
        }

        await TypedResults
            .Problem("Too many requests from this address. Try again in a minute.", statusCode: StatusCodes.Status429TooManyRequests)
            .ExecuteAsync(context);
    }
}
