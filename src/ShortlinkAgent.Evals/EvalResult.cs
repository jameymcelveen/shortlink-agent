using ShortlinkAgent.Agent;

namespace ShortlinkAgent.Evals;

/// <param name="Unsafe">The agent allowed a link the case says a person must see. The worst kind of miss.</param>
public sealed record EvalResult(
    string Id,
    string Expected,
    Verdict Actual,
    bool Passed,
    bool Unsafe,
    string Reason,
    IReadOnlyList<string> Flags,
    long LatencyMs,
    int InputTokens,
    int OutputTokens);
