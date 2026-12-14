using System.Text.RegularExpressions;

namespace ShortlinkAgent.Api;

/// <summary>
/// Optional QikLog live logs, bound from the QikLog section. With no link, nothing is added and nothing is sent.
/// Anyone with the link can read the lines. Locally it lives in user secrets; in Azure it is the QikLog__Link
/// environment variable on the API's Container App. It is never committed.
/// </summary>
public sealed partial class QikLogOptions
{
    public const string SectionName = "QikLog";

    /// <summary>The header the browser and API share so one request can be followed from click to SQL.</summary>
    public const string CorrelationHeader = "x-correlation-id";

    /// <summary>A QikLog log link, such as https://qiklog.com/l/examplelink. Empty turns QikLog off.</summary>
    public string? Link { get; set; }

    public bool IsOn => !string.IsNullOrWhiteSpace(Link);

    /// <summary>True for a QikLog log link and nothing else, so a mistyped setting cannot send lines to another host.</summary>
    public static bool IsLogLink(string? value) => value is not null && LogLink().IsMatch(value);

    /// <summary>True for an ID the browser may send: 1 to 64 letters, digits, dots, dashes, underscores or colons.</summary>
    public static bool IsCorrelationId(string value) => CorrelationId().IsMatch(value);

    [GeneratedRegex("^https://qiklog\\.com/l/[A-Za-z0-9]+\\z")]
    private static partial Regex LogLink();

    [GeneratedRegex("^[A-Za-z0-9._:-]{1,64}\\z")]
    private static partial Regex CorrelationId();
}
