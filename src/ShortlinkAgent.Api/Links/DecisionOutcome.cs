namespace ShortlinkAgent.Links;

public enum DecisionOutcome
{
    Done,
    NotFound,

    /// <summary>The token is missing or belongs to someone else.</summary>
    NotYours,

    /// <summary>The link is not pending, so there is nothing to decide.</summary>
    NotPending,
}
