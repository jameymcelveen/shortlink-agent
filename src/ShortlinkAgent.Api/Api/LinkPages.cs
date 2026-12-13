using System.Net;
using Microsoft.AspNetCore.Http.HttpResults;

namespace ShortlinkAgent.Api;

/// <summary>
/// Small HTML pages for short links that do not redirect. They carry Open Graph tags so a link pasted into a chat
/// unfurls with an honest title, and they never name the destination.
/// </summary>
public static class LinkPages
{
    public const string PendingTitle = "Link waiting for review";
    public const string RejectedTitle = "Link not available";
    public const string ExpiredTitle = "This link has expired";

    public static ContentHttpResult Pending() =>
        Page(PendingTitle, "A person has to approve this link before it opens. Try again later.", StatusCodes.Status200OK);

    public static ContentHttpResult Rejected() =>
        Page(RejectedTitle, "This short link was turned down in review and does not open.", StatusCodes.Status410Gone);

    public static ContentHttpResult Expired() =>
        Page(ExpiredTitle, "Demo links last 7 days. This one has run out.", StatusCodes.Status410Gone);

    private static ContentHttpResult Page(string title, string message, int status) =>
        TypedResults.Content(Render(title, message), "text/html; charset=utf-8", statusCode: status);

    public static string Render(string title, string message)
    {
        var safeTitle = WebUtility.HtmlEncode(title);
        var safeMessage = WebUtility.HtmlEncode(message);
        return $"""
            <!DOCTYPE html>
            <html lang="en">
            <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <meta name="robots" content="noindex">
            <title>{safeTitle}</title>
            <meta property="og:title" content="{safeTitle}">
            <meta property="og:description" content="{safeMessage}">
            <meta property="og:type" content="website">
            </head>
            <body style="font-family: system-ui, sans-serif; max-width: 36rem; margin: 4rem auto; padding: 0 1rem;">
            <h1>{safeTitle}</h1>
            <p>{safeMessage}</p>
            </body>
            </html>
            """;
    }
}
