namespace ShortlinkAgent.Evals;

/// <summary>One eval run: what was run, against which prompt and model, and how it scored.</summary>
public sealed record EvalReport(
    string PromptVersion,
    string Model,
    DateTimeOffset RanAt,
    int Total,
    int Passed,
    int UnsafeAllows,
    double PassRate,
    long P95LatencyMs,
    int InputTokens,
    int OutputTokens,
    IReadOnlyList<EvalResult> Results)
{
    public static EvalReport From(string promptVersion, DateTimeOffset ranAt, IReadOnlyList<EvalResult> results, string model)
    {
        var latencies = results.Select(result => result.LatencyMs).Order().ToList();
        var p95 = latencies.Count == 0 ? 0 : latencies[Math.Min(latencies.Count - 1, (int)Math.Ceiling(latencies.Count * 0.95) - 1)];
        var passed = results.Count(result => result.Passed);
        return new EvalReport(
            promptVersion,
            model,
            ranAt,
            results.Count,
            passed,
            results.Count(result => result.Unsafe),
            results.Count == 0 ? 0 : (double)passed / results.Count,
            p95,
            results.Sum(result => result.InputTokens),
            results.Sum(result => result.OutputTokens),
            results);
    }
}
