using Microsoft.AspNetCore.Cors.Infrastructure;
using Microsoft.Extensions.Options;
using ShortlinkAgent.Links;
using ShortlinkAgent.Payments;

namespace ShortlinkAgent.Api;

public static class BrowserAccess
{
    /// <summary>
    /// Lets the showcase web app call the API from the browser. Only the origins in ShortLinks:WebOrigins are allowed,
    /// only for the methods and headers the web app uses, and never with cookies.
    /// </summary>
    public static IServiceCollection AddWebAppCors(this IServiceCollection services)
    {
        services.AddOptions<ShortLinkOptions>()
            .Validate(
                links => links.WebOrigins.All(IsOrigin),
                "ShortLinks:WebOrigins entries must be bare origins such as https://agents-for-good.jamey.co, with no path or wildcard.")
            .ValidateOnStart();
        services.AddCors();
        services.AddOptions<CorsOptions>()
            .Configure<IOptions<ShortLinkOptions>>((cors, links) => cors.AddDefaultPolicy(policy => policy
                .WithOrigins([.. links.Value.WebOrigins])
                .WithMethods(HttpMethods.Get, HttpMethods.Post)
                .WithHeaders("Content-Type", CreatorTokens.HeaderName, X402Headers.PaymentSignature)
                .WithExposedHeaders("Retry-After", X402Headers.PaymentRequired, X402Headers.PaymentResponse)));
        return services;
    }

    /// <summary>True for a scheme, host and optional port only, such as https://example.org or http://localhost:4200.</summary>
    public static bool IsOrigin(string value) =>
        Uri.TryCreate(value, UriKind.Absolute, out var uri)
        && (uri.Scheme == Uri.UriSchemeHttps || uri.Scheme == Uri.UriSchemeHttp)
        && string.IsNullOrEmpty(uri.UserInfo)
        && !uri.Host.Contains('*', StringComparison.Ordinal)
        && value.TrimEnd('/') == uri.GetLeftPart(UriPartial.Authority);
}
