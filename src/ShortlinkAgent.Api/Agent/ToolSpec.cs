namespace ShortlinkAgent.Agent;

/// <param name="ParametersSchema">JSON schema for the arguments.</param>
public sealed record ToolSpec(string Name, string Description, string ParametersSchema);
