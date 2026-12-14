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
            .Configure<IOptions<ShortLinkOptions>, IOptions<QikLogOptions>>((cors, links, qikLog) => cors.AddDefaultPolicy(policy => policy
                .WithOrigins([.. links.Value.WebOrigins])
                .WithMethods(HttpMethods.Get, HttpMethods.Post)
                .WithHeaders(AllowedHeaders(qikLog.Value))
                .WithExposedHeaders("Retry-After", X402Headers.PaymentRequired, X402Headers.PaymentResponse)));
        return services;
    }

    /// <summary>The request headers the web app sends. The correlation ID is allowed only while live logs are on.</summary>
    public static string[] AllowedHeaders(QikLogOptions qikLog) => qikLog.IsOn
        ? ["Content-Type", CreatorTokens.HeaderName, X402Headers.PaymentSignature, QikLogOptions.CorrelationHeader]
        : ["Content-Type", CreatorTokens.HeaderName, X402Headers.PaymentSignature];

    /// <summary>True for a scheme, host and optional port only, such as https://example.org or http://localhost:4200.</summary>
    public static bool IsOrigin(string value) =>
        Uri.TryCreate(value, UriKind.Absolute, out var uri)
        && (uri.Scheme == Uri.UriSchemeHttps || uri.Scheme == Uri.UriSchemeHttp)
        && string.IsNullOrEmpty(uri.UserInfo)
        && !uri.Host.Contains('*', StringComparison.Ordinal)
        && value.TrimEnd('/') == uri.GetLeftPart(UriPartial.Authority);
}
