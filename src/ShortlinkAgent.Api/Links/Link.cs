namespace ShortlinkAgent.Links;

public sealed record Link(string Code, string Url, DateTimeOffset CreatedAt)
{
    public const int MaxUrlLength = 2048;
}
