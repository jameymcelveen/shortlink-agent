using ShortlinkAgent.Api;

namespace ShortlinkAgent.UnitTests;

public sealed class QikLogOptionsTests
{
    [Fact]
    public void A_QikLog_log_link_is_accepted() => Assert.True(QikLogOptions.IsLogLink("https://qiklog.com/l/examplelink"));

    [Theory]
    [InlineData(null)]
    [InlineData("http://qiklog.com/l/examplelink")]
    [InlineData("https://qiklog.com.evil.example/l/examplelink")]
    [InlineData("https://169.254.169.254/l/examplelink")]
    [InlineData("https://qiklog.com/l/examplelink/../../admin")]
    [InlineData("https://user@qiklog.com/l/examplelink")]
    public void Anything_else_is_refused(string? link) => Assert.False(QikLogOptions.IsLogLink(link));

    [Theory]
    [InlineData("3f2a9c1e-7b44-4d0e-9a8c-2b1f6e5d4c3b")]
    [InlineData("install-check-1")]
    public void Ordinary_correlation_ids_are_kept(string id) => Assert.True(QikLogOptions.IsCorrelationId(id));

    [Theory]
    [InlineData("")]
    [InlineData("has space")]
    [InlineData("line\nbreak")]
    [InlineData("trace:123")]
    [InlineData("0123456789012345678901234567890123456789012345678901234567890123456789")]
    public void Odd_correlation_ids_are_dropped(string id) => Assert.False(QikLogOptions.IsCorrelationId(id));
}
