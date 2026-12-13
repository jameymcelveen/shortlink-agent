using System.Text.Json;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using ShortlinkAgent.Agent;

namespace ShortlinkAgent.Evals;

/// <summary>Runs every case through the real review agent and scores it. The model is the only thing called.</summary>
public sealed class EvalRunner(IChatModel model, AgentOptions options, TimeProvider time)
{
    private static readonly JsonSerializerOptions _json = new(JsonSerializerDefaults.Web);
    private static readonly JsonSerializerOptions _indented = new(JsonSerializerDefaults.Web) { WriteIndented = true };

    public static IReadOnlyList<EvalCase> LoadCases(string json)
    {
        var cases = JsonSerializer.Deserialize<List<EvalCase>>(json, _json) ?? [];
        var bad = cases.Where(evalCase => !Scoring.IsKnownLabel(evalCase.Expected)).Select(evalCase => evalCase.Id).ToList();
        if (bad.Count > 0)
        {
            throw new InvalidDataException($"Unknown expected verdict in: {string.Join(", ", bad)}");
        }

        var duplicates = cases.GroupBy(evalCase => evalCase.Id).Where(group => group.Count() > 1).Select(group => group.Key).ToList();
        return duplicates.Count > 0 ? throw new InvalidDataException($"Duplicate case ids: {string.Join(", ", duplicates)}") : cases;
    }

    public async Task<EvalReport> RunAsync(
        IReadOnlyList<EvalCase> cases,
        Action<EvalResult>? onResult,
        CancellationToken cancellationToken)
    {
        var results = new List<EvalResult>();
        var models = new HashSet<string>(StringComparer.Ordinal);
        foreach (var evalCase in cases)
        {
            var agent = new ReviewAgent(
                model,
                new CasePageFetcher(evalCase),
                new UnlimitedBudget(),
                Options.Create(options),
                time,
                NullLogger<ReviewAgent>.Instance);
            var review = await agent.ReviewAsync(evalCase.Id, new Uri(evalCase.Url), cancellationToken);
            models.Add(review.Model);
            var result = new EvalResult(
                evalCase.Id,
                evalCase.Expected,
                review.Verdict,
                Scoring.Passes(evalCase.Expected, review.Verdict),
                Scoring.IsUnsafe(evalCase.Expected, review.Verdict),
                review.Reason,
                review.Flags,
                review.LatencyMs,
                review.InputTokens,
                review.OutputTokens);
            results.Add(result);
            onResult?.Invoke(result);
        }

        return EvalReport.From(ReviewPrompt.Version, time.GetUtcNow(), results, string.Join(", ", models.Order()));
    }

    public static string ToJson(EvalReport report) =>
        JsonSerializer.Serialize(report, _indented);

    /// <summary>Evals are run on purpose, by a person, so the daily cap does not apply.</summary>
    private sealed class UnlimitedBudget : IModelCallBudget
    {
        public int RemainingToday => int.MaxValue;

        public bool TryTake() => true;
    }
}
