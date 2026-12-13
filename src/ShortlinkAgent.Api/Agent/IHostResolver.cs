using System.Net;

namespace ShortlinkAgent.Agent;

public interface IHostResolver
{
    Task<IPAddress[]> ResolveAsync(string host, CancellationToken cancellationToken);
}
