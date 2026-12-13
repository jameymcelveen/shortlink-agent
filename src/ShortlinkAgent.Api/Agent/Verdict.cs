using System.Text.Json.Serialization;

namespace ShortlinkAgent.Agent;

[JsonConverter(typeof(JsonStringEnumConverter<Verdict>))]
public enum Verdict
{
    /// <summary>Ordinary content the agent could see. The link goes live.</summary>
    [JsonStringEnumMemberName("allow")]
    Allow,

    /// <summary>Unclear or sensitive. A person decides.</summary>
    [JsonStringEnumMemberName("review")]
    Review,

    /// <summary>Likely harmful. The link waits, and its page never shows the destination.</summary>
    [JsonStringEnumMemberName("block")]
    Block,
}
