using System.Text.Json.Serialization;

namespace ShortlinkAgent.Links;

// Unknown fields are refused so a caller who asks for a review before slice 2 exists
// gets an error, not an unreviewed live link.
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record CreateLinkRequest(string? Url);
