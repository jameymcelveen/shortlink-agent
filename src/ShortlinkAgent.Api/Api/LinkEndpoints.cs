using System.Globalization;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using ShortlinkAgent.Agent;
using ShortlinkAgent.Links;

namespace ShortlinkAgent.Api;

public static class LinkEndpoints
{
    public static void MapLinkEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapPost("/links", CreateAsync).WithName("CreateLink").WithTags("Links")
            .WithSummary("Create a short link")
            .WithDescription("With review set to true, the agent checks the page first. A risky link waits for its creator to approve it.");
        app.MapGet("/{code}", OpenAsync).WithName("OpenLink").WithTags("Links")
            .WithSummary("Redirect to the original address")
            .WithDescription("Only a live link redirects. A pending, rejected or expired link gets a short page that never names the destination.");
        app.MapGet("/links/{code}", GetDetailsAsync).WithName("GetLink").WithTags("Links").WithSummary("Get a link and its status");
        app.MapGet("/links/{code}/stats", GetStatsAsync).WithName("GetLinkStats").WithTags("Links").WithSummary("Count clicks on a link");
        app.MapGet("/links/{code}/review", GetReviewAsync).WithName("GetLinkReview").WithTags("Agent")
            .WithSummary("Replay the agent's review step by step");
        app.MapPost("/links/{code}/approve", ApproveAsync).WithName("ApproveLink").WithTags("Agent")
            .WithSummary("Approve a pending link (creator only)");
        app.MapPost("/links/{code}/reject", RejectAsync).WithName("RejectLink").WithTags("Agent")
            .WithSummary("Reject a pending link (creator only)");
    }

    internal static async Task<Results<Created<CreateLinkResult>, ProblemHttpResult>> CreateAsync(
        CreateLinkRequest request,
        ILinkService links,
        ReviewRateLimit reviewLimit,
        HttpContext context,
        CancellationToken cancellationToken)
    {
        if (request.Review && reviewLimit.TryAcquire(context) is { } retryAfter)
        {
            context.Response.Headers.RetryAfter = Math.Ceiling(retryAfter.TotalSeconds).ToString(CultureInfo.InvariantCulture);
            return TypedResults.Problem(
                "Too many agent reviews from this address. Try again in a minute.",
                statusCode: StatusCodes.Status429TooManyRequests);
        }

        var result = await links.CreateAsync(request, cancellationToken);
        return result.IsSuccess
            ? TypedResults.Created(result.Value.ShortUrl, result.Value)
            : TypedResults.Problem(result.Error, statusCode: StatusCodes.Status400BadRequest);
    }

    private static async Task<Results<RedirectHttpResult, ContentHttpResult, ProblemHttpResult>> OpenAsync(
        string code,
        ILinkService links,
        CancellationToken cancellationToken)
    {
        var open = await links.OpenAsync(code, cancellationToken);
        return open.Outcome switch
        {
            OpenOutcome.Redirect => TypedResults.Redirect(open.Url!),
            OpenOutcome.Pending => LinkPages.Pending(),
            OpenOutcome.Rejected => LinkPages.Rejected(),
            OpenOutcome.Expired => LinkPages.Expired(),
            _ => UnknownCode(),
        };
    }

    private static async Task<Results<Ok<LinkDetails>, ProblemHttpResult>> GetDetailsAsync(
        string code,
        ILinkService links,
        CancellationToken cancellationToken)
    {
        var details = await links.GetDetailsAsync(code, cancellationToken);
        return details is null ? UnknownCode() : TypedResults.Ok(details);
    }

    private static async Task<Results<Ok<LinkStats>, ProblemHttpResult>> GetStatsAsync(
        string code,
        ILinkService links,
        CancellationToken cancellationToken)
    {
        var stats = await links.GetStatsAsync(code, cancellationToken);
        return stats is null ? UnknownCode() : TypedResults.Ok(stats);
    }

    private static async Task<Results<Ok<AgentReview>, ProblemHttpResult>> GetReviewAsync(
        string code,
        ILinkService links,
        CancellationToken cancellationToken)
    {
        var review = await links.GetReviewAsync(code, cancellationToken);
        return review is null
            ? TypedResults.Problem("No agent review exists for this code.", statusCode: StatusCodes.Status404NotFound)
            : TypedResults.Ok(review);
    }

    private static Task<Results<Ok<LinkDetails>, ProblemHttpResult>> ApproveAsync(
        string code,
        [FromHeader(Name = CreatorTokens.HeaderName)] string? creatorToken,
        ILinkService links,
        CancellationToken cancellationToken) => DecideAsync(code, creatorToken, approve: true, links, cancellationToken);

    private static Task<Results<Ok<LinkDetails>, ProblemHttpResult>> RejectAsync(
        string code,
        [FromHeader(Name = CreatorTokens.HeaderName)] string? creatorToken,
        ILinkService links,
        CancellationToken cancellationToken) => DecideAsync(code, creatorToken, approve: false, links, cancellationToken);

    private static async Task<Results<Ok<LinkDetails>, ProblemHttpResult>> DecideAsync(
        string code,
        string? creatorToken,
        bool approve,
        ILinkService links,
        CancellationToken cancellationToken)
    {
        var decision = await links.DecideAsync(code, creatorToken, approve, cancellationToken);
        return decision.Outcome switch
        {
            DecisionOutcome.Done => TypedResults.Ok(decision.Link!),
            DecisionOutcome.NotYours => TypedResults.Problem(
                $"Only the person who created this link can decide on it. Send its creator token as {CreatorTokens.HeaderName}.",
                statusCode: StatusCodes.Status403Forbidden),
            DecisionOutcome.NotPending => TypedResults.Problem(
                "This link is not waiting for review.",
                statusCode: StatusCodes.Status409Conflict),
            _ => UnknownCode(),
        };
    }

    private static ProblemHttpResult UnknownCode() =>
        TypedResults.Problem("No link has this code.", statusCode: StatusCodes.Status404NotFound);
}
