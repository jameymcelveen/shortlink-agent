using ShortlinkAgent.Api;

namespace ShortlinkAgent.UnitTests;

public sealed class BrowserAccessTests
{
    [Theory]
    [InlineData("https://agents-for-good.jamey.co")]
    [InlineData("https://agents-for-good.jameymcelveen.com/")]
    [InlineData("http://localhost:4200")]
    public void Bare_origins_are_accepted(string origin) => Assert.True(BrowserAccess.IsOrigin(origin));

    [Theory]
    [InlineData("*")]
    [InlineData("https://*.jamey.co")]
    [InlineData("https://agents-for-good.jamey.co/app")]
    [InlineData("https://agents-for-good.jamey.co?x=1")]
    [InlineData("https://user@agents-for-good.jamey.co")]
    [InlineData("ftp://agents-for-good.jamey.co")]
    [InlineData("agents-for-good.jamey.co")]
    public void Anything_else_is_refused(string origin) => Assert.False(BrowserAccess.IsOrigin(origin));

    [Fact]
    public void The_correlation_id_header_is_allowed_only_while_live_logs_are_on()
    {
        Assert.DoesNotContain(QikLogOptions.CorrelationHeader, BrowserAccess.AllowedHeaders(new QikLogOptions()));
        Assert.Contains(QikLogOptions.CorrelationHeader, BrowserAccess.AllowedHeaders(new QikLogOptions { Link = "https://qiklog.com/l/examplelink" }));
    }

    [Fact]
    public void The_correlation_id_header_is_exposed_only_while_live_logs_are_on()
    {
        Assert.DoesNotContain(QikLogOptions.CorrelationHeader, BrowserAccess.ExposedHeaders(new QikLogOptions()));
        Assert.Contains(QikLogOptions.CorrelationHeader, BrowserAccess.ExposedHeaders(new QikLogOptions { Link = "https://qiklog.com/l/examplelink" }));
    }
}
