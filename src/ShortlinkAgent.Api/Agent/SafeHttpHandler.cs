using System.Net;
using System.Net.Sockets;
using ShortlinkAgent.Links;

namespace ShortlinkAgent.Agent;

/// <summary>
/// An HTTP handler that resolves each host name itself, refuses it if any of its addresses is private or local, and
/// then connects to one of the addresses it checked. Connecting to the checked address, instead of letting the
/// handler look the name up again, closes the gap where DNS answers differently the second time (DNS rebinding).
/// </summary>
public static class SafeHttpHandler
{
    public static SocketsHttpHandler Create(IHostResolver resolver, TimeSpan connectTimeout) => new()
    {
        AllowAutoRedirect = false, // the fetcher follows redirects itself and checks each hop
        UseProxy = false, // a proxy would make the DNS lookup and connect for us, past this check
        UseCookies = false,
        AutomaticDecompression = DecompressionMethods.All,
        ConnectTimeout = connectTimeout,
        PooledConnectionLifetime = TimeSpan.FromMinutes(1),
        ConnectCallback = (context, cancellationToken) => ConnectAsync(resolver, context.DnsEndPoint, cancellationToken),
    };

    private static async ValueTask<Stream> ConnectAsync(
        IHostResolver resolver,
        DnsEndPoint endPoint,
        CancellationToken cancellationToken)
    {
        var addresses = await ResolveAsync(resolver, endPoint.Host, cancellationToken);
        if (addresses.Length == 0)
        {
            throw new UnsafeAddressException($"{endPoint.Host} has no address.");
        }

        if (Array.Exists(addresses, NonPublicNetworks.Contains))
        {
            throw new UnsafeAddressException($"{endPoint.Host} leads to a private or local address.");
        }

        var socket = new Socket(SocketType.Stream, ProtocolType.Tcp) { NoDelay = true };
        try
        {
            await socket.ConnectAsync(addresses, endPoint.Port, cancellationToken);
            return new NetworkStream(socket, ownsSocket: true);
        }
        catch
        {
            socket.Dispose();
            throw;
        }
    }

    private static async Task<IPAddress[]> ResolveAsync(IHostResolver resolver, string host, CancellationToken cancellationToken) =>
        IPAddress.TryParse(host.Trim('[', ']'), out var literal)
            ? [literal]
            : await resolver.ResolveAsync(host, cancellationToken);
}
