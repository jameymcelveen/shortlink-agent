namespace ShortlinkAgent.Links;

/// <param name="Url">The destination. Set only for <see cref="OpenOutcome.Redirect"/>, so no other page can leak it.</param>
public sealed record OpenResult(OpenOutcome Outcome, string? Url = null);
