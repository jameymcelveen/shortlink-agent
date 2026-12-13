using System.Net;
using System.Text.RegularExpressions;

namespace ShortlinkAgent.Agent;

/// <summary>Pulls the title and visible text out of HTML. Plain and forgiving: it only feeds a short excerpt to the agent.</summary>
public static partial class PageText
{
    public const int MaxTitleLength = 200;

    public static (string? Title, string Text) Extract(string html, int maxTextLength)
    {
        var titleMatch = TitleTag().Match(html);
        var title = titleMatch.Success ? Clean(titleMatch.Groups[1].Value, MaxTitleLength) : null;

        var body = NonText().Replace(html, " ");
        body = Tag().Replace(body, " ");
        return (string.IsNullOrEmpty(title) ? null : title, Clean(body, maxTextLength));
    }

    public static string Clean(string text, int maxLength)
    {
        var plain = Whitespace().Replace(WebUtility.HtmlDecode(text), " ").Trim();
        return plain.Length <= maxLength ? plain : plain[..maxLength];
    }

    [GeneratedRegex(@"<title[^>]*>(.*?)</title\s*>", RegexOptions.IgnoreCase | RegexOptions.Singleline, 1000)]
    private static partial Regex TitleTag();

    [GeneratedRegex(@"<(script|style|noscript|template|head|title)\b.*?</\1\s*>|<!--.*?-->", RegexOptions.IgnoreCase | RegexOptions.Singleline, 1000)]
    private static partial Regex NonText();

    [GeneratedRegex(@"<[^>]*>", RegexOptions.Singleline, 1000)]
    private static partial Regex Tag();

    [GeneratedRegex(@"\s+", RegexOptions.None, 1000)]
    private static partial Regex Whitespace();
}
