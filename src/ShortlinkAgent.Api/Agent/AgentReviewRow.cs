using System.Text.Json;

namespace ShortlinkAgent.Agent;

/// <summary>How an agent review is stored in SQL Server: one row per run, with its steps and flags as JSON.</summary>
public sealed class AgentReviewRow
{
    private static readonly JsonSerializerOptions _json = new(JsonSerializerDefaults.Web);

    public long Id { get; set; }

    public required string Code { get; set; }

    public Verdict Verdict { get; set; }

    public required string Reason { get; set; }

    public string? SuggestedAlias { get; set; }

    public required string PromptVersion { get; set; }

    public required string Model { get; set; }

    public long LatencyMs { get; set; }

    public int InputTokens { get; set; }

    public int OutputTokens { get; set; }

    public required string FlagsJson { get; set; }

    public required string StepsJson { get; set; }

    public DateTimeOffset ReviewedAt { get; set; }

    public static AgentReviewRow From(AgentReview review) => new()
    {
        Code = review.Code,
        Verdict = review.Verdict,
        Reason = review.Reason,
        SuggestedAlias = review.SuggestedAlias,
        PromptVersion = review.PromptVersion,
        Model = review.Model,
        LatencyMs = review.LatencyMs,
        InputTokens = review.InputTokens,
        OutputTokens = review.OutputTokens,
        FlagsJson = JsonSerializer.Serialize(review.Flags, _json),
        StepsJson = JsonSerializer.Serialize(review.Steps, _json),
        ReviewedAt = review.ReviewedAt,
    };

    public AgentReview ToReview() => new(
        Code,
        Verdict,
        Reason,
        SuggestedAlias,
        PromptVersion,
        Model,
        LatencyMs,
        InputTokens,
        OutputTokens,
        JsonSerializer.Deserialize<List<string>>(FlagsJson, _json) ?? [],
        JsonSerializer.Deserialize<List<AgentStep>>(StepsJson, _json) ?? [],
        ReviewedAt);
}
