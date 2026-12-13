using ShortlinkAgent.Links;

namespace ShortlinkAgent.Scenarios;

/// <summary>What one scenario has created and received so far, shared by the agent and sharing steps.</summary>
public sealed class ReviewContext
{
    public string Url { get; set; } = "https://example.com/";

    public List<CreateLinkResult> Created { get; } = [];

    public List<HttpResponseMessage> Responses { get; } = [];

    public CreateLinkResult Last => Created.Count > 0 ? Created[^1] : throw new InvalidOperationException("No link was created yet.");

    public HttpResponseMessage LastResponse =>
        Responses.Count > 0 ? Responses[^1] : throw new InvalidOperationException("No request was sent yet.");
}
