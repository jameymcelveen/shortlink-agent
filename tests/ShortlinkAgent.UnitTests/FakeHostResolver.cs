using System.Net;
using ShortlinkAgent.Agent;

namespace ShortlinkAgent.UnitTests;

public sealed class FakeHostResolver(params string[] addresses) : IHostResolver
{
    public Task<IPAddress[]> ResolveAsync(string host, CancellationToken cancellationToken) =>
        Task.FromResult(addresses.Select(IPAddress.Parse).ToArray());
}
