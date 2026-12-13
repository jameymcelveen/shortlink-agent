using Microsoft.Extensions.Configuration;

namespace ShortlinkAgent.Mcp;

/// <summary>Where the shortlink API lives. Read from Shortlink:ApiUrl, or SHORTLINK_API_URL as the agent skill uses.</summary>
public sealed record ShortlinkApiOptions(Uri? ApiUrl)
{
    public const string SectionName = "Shortlink";

    public const string EnvironmentVariable = "SHORTLINK_API_URL";

    public static ShortlinkApiOptions FromConfiguration(IConfiguration configuration)
    {
        var text = configuration[EnvironmentVariable] ?? configuration[$"{SectionName}:ApiUrl"];
        return new ShortlinkApiOptions(Uri.TryCreate(text, UriKind.Absolute, out var url) ? url : null);
    }

    /// <summary>The API address with a trailing slash, so relative paths such as links/ABC keep any path prefix.</summary>
    public Uri? BaseAddress => ApiUrl is null || ApiUrl.AbsoluteUri.EndsWith('/') ? ApiUrl : new Uri(ApiUrl.AbsoluteUri + "/");

    /// <summary>Null when the address is usable. Only https, or http on this machine, so a creator token never crosses a network in the clear.</summary>
    public string? Validate()
    {
        if (ApiUrl is null)
        {
            return $"Set {EnvironmentVariable} (or {SectionName}__ApiUrl) to the API's absolute address, such as https://lnk.jamey.co.";
        }

        var secure = ApiUrl.Scheme == Uri.UriSchemeHttps || (ApiUrl.Scheme == Uri.UriSchemeHttp && ApiUrl.IsLoopback);
        return secure ? null : $"{EnvironmentVariable} must use https, or http on localhost. Got {ApiUrl.Scheme}.";
    }
}
