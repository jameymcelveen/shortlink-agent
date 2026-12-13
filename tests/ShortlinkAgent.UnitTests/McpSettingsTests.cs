using Microsoft.Extensions.Configuration;
using ShortlinkAgent.Mcp;

namespace ShortlinkAgent.UnitTests;

public sealed class McpSettingsTests
{
    [Theory]
    [InlineData("https://lnk.jamey.co")]
    [InlineData("http://localhost:8080")]
    [InlineData("http://127.0.0.1:8080")]
    public void An_https_or_local_address_is_accepted(string url) =>
        Assert.Null(Read(new() { ["SHORTLINK_API_URL"] = url }).Validate());

    [Theory]
    [InlineData("http://lnk.jamey.co")]
    [InlineData("ftp://lnk.jamey.co")]
    public void Plain_http_to_another_machine_is_refused(string url) =>
        Assert.NotNull(Read(new() { ["SHORTLINK_API_URL"] = url }).Validate());

    [Fact]
    public void A_missing_or_relative_address_is_refused()
    {
        Assert.NotNull(Read([]).Validate());
        Assert.NotNull(Read(new() { ["SHORTLINK_API_URL"] = "lnk.jamey.co" }).Validate());
    }

    [Fact]
    public void The_environment_variable_wins_over_the_settings_file()
    {
        var options = Read(new()
        {
            ["Shortlink:ApiUrl"] = "https://lnk.jamey.co",
            ["SHORTLINK_API_URL"] = "http://localhost:8080",
        });

        Assert.Equal(new Uri("http://localhost:8080"), options.ApiUrl);
    }

    [Fact]
    public void A_path_prefix_on_the_API_address_is_kept()
    {
        var options = Read(new() { ["SHORTLINK_API_URL"] = "https://example.org/shortlinks" });

        Assert.Equal(new Uri("https://example.org/shortlinks/links/BCDFGHJ"), new Uri(options.BaseAddress!, "links/BCDFGHJ"));
    }

    [Theory]
    [InlineData("BCDFGHJ", true)]
    [InlineData("my-alias_2", true)]
    [InlineData("../links", false)]
    [InlineData("BCD/approve", false)]
    [InlineData("BCD?x=1", false)]
    [InlineData("", false)]
    [InlineData(null, false)]
    public void Only_plain_codes_reach_a_request_path(string? code, bool allowed) =>
        Assert.Equal(allowed, ShortCodes.IsWellFormed(code));

    private static ShortlinkApiOptions Read(Dictionary<string, string?> values) =>
        ShortlinkApiOptions.FromConfiguration(new ConfigurationBuilder().AddInMemoryCollection(values).Build());
}
