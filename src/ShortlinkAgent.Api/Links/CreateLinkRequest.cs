using System.Text.Json.Serialization;

namespace ShortlinkAgent.Links;

// Unknown fields are refused, so a misspelled "review" is an error instead of an unreviewed live link.
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record CreateLinkRequest(string? Url, bool Review = false);
