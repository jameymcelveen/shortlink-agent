namespace ShortlinkAgent.Agent;

public interface IReviewAgent
{
    /// <summary>
    /// Reviews a link. Never throws for a model or network failure: it returns a review verdict with a flag, so the
    /// link waits for a person.
    /// </summary>
    Task<AgentReview> ReviewAsync(string code, Uri url, CancellationToken cancellationToken);
}
