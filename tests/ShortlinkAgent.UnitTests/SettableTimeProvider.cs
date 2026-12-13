namespace ShortlinkAgent.UnitTests;

/// <summary>A clock fixed at a known moment until a test moves it.</summary>
public sealed class SettableTimeProvider : TimeProvider
{
    public DateTimeOffset Now { get; set; } = new(2026, 12, 13, 12, 0, 0, TimeSpan.Zero);

    public override DateTimeOffset GetUtcNow() => Now;
}
