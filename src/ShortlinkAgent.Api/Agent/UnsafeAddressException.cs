namespace ShortlinkAgent.Agent;

/// <summary>Thrown inside the connect step when a host name leads to an address the fetcher must not reach.</summary>
public sealed class UnsafeAddressException : Exception
{
    public UnsafeAddressException()
    {
    }

    public UnsafeAddressException(string message)
        : base(message)
    {
    }

    public UnsafeAddressException(string message, Exception innerException)
        : base(message, innerException)
    {
    }
}
