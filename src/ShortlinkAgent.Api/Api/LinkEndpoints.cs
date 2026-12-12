using Microsoft.AspNetCore.Http.HttpResults;
using ShortlinkAgent.Links;

namespace ShortlinkAgent.Api;

public static class LinkEndpoints
{
    public static void MapLinkEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapPost("/links", CreateAsync).WithName("CreateLink").WithSummary("Create a short link");
        app.MapGet("/{code}", OpenAsync).WithName("OpenLink").WithSummary("Redirect to the original address");
        app.MapGet("/links/{code}/stats", GetStatsAsync).WithName("GetLinkStats").WithSummary("Count clicks on a link");
    }

    private static async Task<Results<Created<CreateLinkResult>, ProblemHttpResult>> CreateAsync(
        CreateLinkRequest request,
        ILinkService links,
        CancellationToken cancellationToken)
    {
        var result = await links.CreateAsync(request, cancellationToken);
        return result.IsSuccess
            ? TypedResults.Created(result.Value.ShortUrl, result.Value)
            : TypedResults.Problem(result.Error, statusCode: StatusCodes.Status400BadRequest);
    }

    private static async Task<Results<RedirectHttpResult, ProblemHttpResult>> OpenAsync(
        string code,
        ILinkService links,
        CancellationToken cancellationToken)
    {
        var url = await links.OpenAsync(code, cancellationToken);
        return url is null ? UnknownCode() : TypedResults.Redirect(url);
    }

    private static async Task<Results<Ok<LinkStats>, ProblemHttpResult>> GetStatsAsync(
        string code,
        ILinkService links,
        CancellationToken cancellationToken)
    {
        var stats = await links.GetStatsAsync(code, cancellationToken);
        return stats is null ? UnknownCode() : TypedResults.Ok(stats);
    }

    private static ProblemHttpResult UnknownCode() =>
        TypedResults.Problem("No link has this code.", statusCode: StatusCodes.Status404NotFound);
}
