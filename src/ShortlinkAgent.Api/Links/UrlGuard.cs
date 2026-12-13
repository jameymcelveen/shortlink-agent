using System.Net;

namespace ShortlinkAgent.Links;

/// <summary>
/// Refuses anything that is not a public http or https address. This checks the address as written. Code that
/// fetches a URL must also check the addresses its host name resolves to.
/// </summary>
public sealed class UrlGuard : IUrlGuard
{
    private static readonly string[] _localSuffixes = [".localhost", ".local", ".internal"];

    public Result<Uri> Check(string? url)
    {
        if (!Uri.TryCreate(url, UriKind.Absolute, out var uri)
            || (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps))
        {
            return Result.Failure<Uri>("The URL must be a full http or https address.");
        }

        // Escaping can make the stored form longer than what was sent, so both are checked.
        if (url.Length > Link.MaxUrlLength || uri.AbsoluteUri.Length > Link.MaxUrlLength)
        {
            return Result.Failure<Uri>($"The URL must be {Link.MaxUrlLength} characters or fewer.");
        }

        return IsLocal(uri.IdnHost.TrimEnd('.'))
            ? Result.Failure<Uri>("The URL must not point to a private or local address.")
            : Result.Success(uri);
    }

    private static bool IsLocal(string host)
    {
        if (IPAddress.TryParse(host, out var address))
        {
            return NonPublicNetworks.Contains(address);
        }

        // A name without a dot, such as localhost or sql, only resolves on a local network.
        return !host.Contains('.', StringComparison.Ordinal)
            || Array.Exists(_localSuffixes, suffix => host.EndsWith(suffix, StringComparison.OrdinalIgnoreCase));
    }
}
