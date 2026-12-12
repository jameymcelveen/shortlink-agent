namespace ShortlinkAgent.Links;

public interface IUrlGuard
{
    /// <summary>Checks an address as written, without a DNS lookup, and returns it in normal form.</summary>
    Result<Uri> Check(string? url);
}
