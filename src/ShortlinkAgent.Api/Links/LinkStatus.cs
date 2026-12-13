using System.Text.Json.Serialization;

namespace ShortlinkAgent.Links;

/// <summary>Where a link stands. Only a live link redirects.</summary>
[JsonConverter(typeof(JsonStringEnumConverter<LinkStatus>))]
public enum LinkStatus
{
    [JsonStringEnumMemberName("live")]
    Live,

    /// <summary>The agent asked for a person, or could not decide. The link waits for its creator.</summary>
    [JsonStringEnumMemberName("pending")]
    Pending,

    [JsonStringEnumMemberName("rejected")]
    Rejected,
}
