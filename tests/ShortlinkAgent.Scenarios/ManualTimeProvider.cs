namespace ShortlinkAgent.Scenarios;

/// <summary>A clock a scenario can move. It follows real time until a scenario sets it.</summary>
public sealed class ManualTimeProvider : TimeProvider
{
    public DateTimeOffset? Now { get; set; }

    public override DateTimeOffset GetUtcNow() => Now ?? base.GetUtcNow();
}
