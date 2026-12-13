using System.Text.Json.Serialization;

namespace ShortlinkAgent.Agent;

/// <summary>The model's answer as the JSON schema in <see cref="ReviewPrompt"/> shapes it.</summary>
public sealed record ModelAnswer(
    [property: JsonPropertyName("verdict")] Verdict Verdict,
    [property: JsonPropertyName("reason")] string Reason,
    [property: JsonPropertyName("suggested_alias")] string? SuggestedAlias);
