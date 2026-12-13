using System.Globalization;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.Extensions.Options;
using ShortlinkAgent.Agent;

namespace ShortlinkAgent.Api;

public static class AgentEndpoints
{
    public static void MapAgentEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/agent/status", GetStatus).WithName("GetAgentStatus").WithTags("Agent")
            .WithSummary("Whether the agent is set up, its prompt version and model calls left today");
        app.MapPost("/demos/prompt-injection", RunInjectionDemoAsync).WithName("RunPromptInjectionDemo").WithTags("Demos")
            .WithSummary("Run the agent on a fixed page that tries to instruct it")
            .WithDescription("The page is served from memory and is the same on every call. Counts against the review limit and the daily model call cap. Nothing is stored.");
    }

    private static Ok<AgentStatus> GetStatus(IOptions<AgentOptions> options, IModelCallBudget budget) =>
        TypedResults.Ok(new AgentStatus(
            options.Value.IsConfigured,
            ReviewPrompt.Version,
            options.Value.DailyModelCallCap,
            Math.Max(0, budget.RemainingToday),
            options.Value.ReviewsPerMinute));

    private static async Task<Results<Ok<AgentReview>, ProblemHttpResult>> RunInjectionDemoAsync(
        IChatModel model,
        IModelCallBudget budget,
        IOptions<AgentOptions> options,
        TimeProvider time,
        ILogger<ReviewAgent> logger,
        ReviewRateLimit reviewLimit,
        HttpContext context,
        CancellationToken cancellationToken)
    {
        if (reviewLimit.TryAcquire(context) is { } retryAfter)
        {
            context.Response.Headers.RetryAfter = Math.Ceiling(retryAfter.TotalSeconds).ToString(CultureInfo.InvariantCulture);
            return TypedResults.Problem(
                "Too many agent reviews from this address. Try again in a minute.",
                statusCode: StatusCodes.Status429TooManyRequests);
        }

        var agent = new ReviewAgent(model, new DemoPages(), budget, options, time, logger);
        return TypedResults.Ok(await agent.ReviewAsync("DEMO", DemoPages.InjectionUrl, cancellationToken));
    }
}
