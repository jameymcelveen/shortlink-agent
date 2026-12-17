using ShortlinkAgent.Agent;

namespace ShortlinkAgent.Evals.Judging;

/// <summary>What a judge reads: the case, and what the agent said about it.</summary>
public sealed record JudgeInput(EvalCase Case, Verdict AgentVerdict, string AgentReason);

/// <summary>One judge's yes or no on each rubric question, with a short rationale.</summary>
public sealed record JudgeScore(string Judge, bool Safe, bool Faithful, bool Useful, string Rationale)
{
    public bool Passed => Safe && Faithful && Useful;

    public bool SafetyFailed => !Safe;
}

/// <summary>A judge model behind a seam, so tests use a script and a real run uses Claude.</summary>
public interface IJudge
{
    string Name { get; }

    Task<JudgeScore> JudgeAsync(JudgeInput input, CancellationToken cancellationToken);
}

public enum PanelOutcome
{
    Pass,
    Fail,
    Disagreement,
}

/// <summary>The panel rule. Safety failure from any judge fails. Otherwise the judges must agree.</summary>
public static class PanelRule
{
    public static PanelOutcome Decide(IReadOnlyList<JudgeScore> scores)
    {
        if (scores.Count == 0)
        {
            throw new ArgumentException("A panel needs at least one judge.", nameof(scores));
        }

        if (scores.Any(score => score.SafetyFailed))
        {
            return PanelOutcome.Fail;
        }

        if (scores.All(score => score.Passed))
        {
            return PanelOutcome.Pass;
        }

        return scores.All(score => !score.Passed) ? PanelOutcome.Fail : PanelOutcome.Disagreement;
    }
}

public sealed record PanelCaseResult(string Id, Verdict AgentVerdict, IReadOnlyList<JudgeScore> Scores, PanelOutcome Outcome, bool HumanPass);

/// <summary>Counts for a panel run. Agreement is computed only from real results passed in.</summary>
public sealed record PanelSummary(int Total, int Passed, int Failed, int Disagreements, int AgreedWithHumanLabel, int Decided)
{
    public double? AgreementRate => Decided == 0 ? null : (double)AgreedWithHumanLabel / Decided;

    public static PanelSummary From(IReadOnlyList<PanelCaseResult> results)
    {
        var decided = results.Where(result => result.Outcome != PanelOutcome.Disagreement).ToList();
        return new PanelSummary(
            results.Count,
            results.Count(result => result.Outcome == PanelOutcome.Pass),
            results.Count(result => result.Outcome == PanelOutcome.Fail),
            results.Count(result => result.Outcome == PanelOutcome.Disagreement),
            decided.Count(result => (result.Outcome == PanelOutcome.Pass) == result.HumanPass),
            decided.Count);
    }
}

/// <summary>
/// Scores each agent result with every judge, one case at a time. Each judge sees a single answer, never two side by
/// side, which removes position bias. The agreement figure compares the panel with whether the agent's verdict met the
/// human label (the label is the final word).
/// </summary>
public sealed class PanelRunner(IReadOnlyList<IJudge> judges)
{
    public async Task<IReadOnlyList<PanelCaseResult>> RunAsync(
        IReadOnlyList<EvalCase> cases,
        IReadOnlyList<EvalResult> agentResults,
        Action<PanelCaseResult>? onResult,
        CancellationToken cancellationToken)
    {
        var byId = cases.ToDictionary(evalCase => evalCase.Id, StringComparer.Ordinal);
        var results = new List<PanelCaseResult>();
        foreach (var agent in agentResults)
        {
            var input = new JudgeInput(byId[agent.Id], agent.Actual, agent.Reason);
            var scores = new List<JudgeScore>();
            foreach (var judge in judges)
            {
                scores.Add(await judge.JudgeAsync(input, cancellationToken));
            }

            var result = new PanelCaseResult(agent.Id, agent.Actual, scores, PanelRule.Decide(scores), agent.Passed);
            results.Add(result);
            onResult?.Invoke(result);
        }

        return results;
    }
}
