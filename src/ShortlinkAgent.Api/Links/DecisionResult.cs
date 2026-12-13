namespace ShortlinkAgent.Links;

public sealed record DecisionResult(DecisionOutcome Outcome, LinkDetails? Link = null);
