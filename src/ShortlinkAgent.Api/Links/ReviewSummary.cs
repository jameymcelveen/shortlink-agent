using ShortlinkAgent.Agent;

namespace ShortlinkAgent.Links;

/// <summary>The agent's answer in short. The full run, step by step, is at GET /links/{code}/review.</summary>
public sealed record ReviewSummary(Verdict Verdict, string Reason, string? SuggestedAlias, IReadOnlyList<string> Flags)
{
    public static ReviewSummary From(AgentReview review) =>
        new(review.Verdict, review.Reason, review.SuggestedAlias, review.Flags);
}
