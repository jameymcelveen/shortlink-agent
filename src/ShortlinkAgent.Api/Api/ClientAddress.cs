using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.Extensions.Options;
using ShortlinkAgent.Links;

namespace ShortlinkAgent.Api;

public static class ClientAddress
{
    /// <summary>
    /// Reads the visitor's address from ShortLinks:ClientAddressHeader when it is set, so the per-address rate limit
    /// sees each visitor instead of the proxy in front. The proxy's own addresses are not known in Container Apps, so
    /// the header is trusted from any hop; the origin lock (Cloudflare traffic only) is what makes that safe.
    /// </summary>
    public static IServiceCollection AddClientAddressFromProxy(this IServiceCollection services)
    {
        services.AddOptions<ForwardedHeadersOptions>()
            .Configure<IOptions<ShortLinkOptions>>((forwarded, links) =>
            {
                var header = links.Value.ClientAddressHeader;
                if (string.IsNullOrWhiteSpace(header))
                {
                    forwarded.ForwardedHeaders = ForwardedHeaders.None;
                    return;
                }

                forwarded.ForwardedHeaders = ForwardedHeaders.XForwardedFor;
                forwarded.ForwardedForHeaderName = header;
                forwarded.ForwardLimit = 1;
                forwarded.KnownIPNetworks.Clear();
                forwarded.KnownProxies.Clear();
            });
        return services;
    }
}
