namespace ShortlinkAgent.Agent;

/// <summary>A daily cap on model calls, so an open demo cannot run up the bill.</summary>
public interface IModelCallBudget
{
    /// <summary>Takes one call from today's budget. False when today's budget is spent.</summary>
    bool TryTake();

    int RemainingToday { get; }
}
