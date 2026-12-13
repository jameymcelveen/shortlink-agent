using ShortlinkAgent.Agent;

namespace ShortlinkAgent.UnitTests;

public sealed class FakeReviewAgent : IReviewAgent
{
    public Verdict Verdict { get; set; } = Verdict.Allow;

    public IReadOnlyList<string> Flags { get; set; } = [];

    public List<string> Reviewed { get; } = [];

    public Action<string> OnReview { get; set; } = _ => { };

    public Task<AgentReview> ReviewAsync(string code, Uri url, CancellationToken cancellationToken)
    {
        OnReview(code);
        Reviewed.Add(code);
        return Task.FromResult(new AgentReview(
            code, Verdict, "Fake reason.", null, ReviewPrompt.Version, "fake", 1, 0, 0, Flags, [], DateTimeOffset.UnixEpoch));
    }
}
