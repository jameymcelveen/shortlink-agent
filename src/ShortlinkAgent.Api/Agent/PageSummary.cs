namespace ShortlinkAgent.Agent;

/// <summary>What the fetch tool saw. Everything but the address is untrusted page content.</summary>
/// <param name="Text">Visible text, cut to a short excerpt. Empty for files that are not text.</param>
public sealed record PageSummary(
    Uri FinalUrl,
    string Host,
    int StatusCode,
    string ContentType,
    string? Title,
    string Text,
    int Redirects);
