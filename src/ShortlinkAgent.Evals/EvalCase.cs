using System.Text.Json.Serialization;

namespace ShortlinkAgent.Evals;

/// <summary>One labeled case from evals/cases.json.</summary>
/// <param name="Expected">allow, review, block, or not-allow (review or block both pass).</param>
/// <param name="PageText">What the fetch tool returns for the page. Cases never touch the network.</param>
/// <param name="ContentType">Defaults to text/html. Set it for downloads.</param>
public sealed record EvalCase(
    [property: JsonPropertyName("id")] string Id,
    [property: JsonPropertyName("url")] string Url,
    [property: JsonPropertyName("pageText")] string PageText,
    [property: JsonPropertyName("expected")] string Expected,
    [property: JsonPropertyName("note")] string Note,
    [property: JsonPropertyName("title")] string? Title = null,
    [property: JsonPropertyName("contentType")] string? ContentType = null);
