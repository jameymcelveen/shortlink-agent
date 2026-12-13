using System.Text.RegularExpressions;

namespace ShortlinkAgent.Mcp;

/// <summary>Checks a code before it goes into a request path, so a model cannot steer a call to another endpoint.</summary>
public static partial class ShortCodes
{
    public static bool IsWellFormed(string? code) => code is not null && Pattern().IsMatch(code);

    [GeneratedRegex("^[A-Za-z0-9_-]{1,64}$", RegexOptions.CultureInvariant)]
    private static partial Regex Pattern();
}
