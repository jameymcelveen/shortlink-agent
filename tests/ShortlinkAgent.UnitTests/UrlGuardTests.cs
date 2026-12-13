using ShortlinkAgent.Links;

namespace ShortlinkAgent.UnitTests;

public sealed class UrlGuardTests
{
    private readonly UrlGuard _guard = new();

    [Theory]
    [InlineData("https://example.com/page?q=1#top")]
    [InlineData("http://example.com")]
    [InlineData("https://example.com:8443/")]
    [InlineData("https://8.8.8.8/")]
    [InlineData("https://172.15.255.255/")]
    [InlineData("https://172.32.0.1/")]
    [InlineData("https://[2606:4700:4700::1111]/")]
    [InlineData("https://localhost.example.com/")]
    public void Public_web_addresses_are_allowed(string url) => Assert.True(_guard.Check(url).IsSuccess);

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("not a url")]
    [InlineData("/relative/path")]
    [InlineData("example.com/no-scheme")]
    [InlineData("ftp://example.com/file")]
    [InlineData("file:///etc/passwd")]
    [InlineData("javascript:alert(1)")]
    [InlineData("data:text/html,hi")]
    public void Anything_but_an_absolute_web_address_is_refused(string? url) => AssertRefused(url);

    [Theory]
    [InlineData("http://localhost/")]
    [InlineData("http://LOCALHOST:5000/")]
    [InlineData("http://localhost./")]
    [InlineData("http://app.localhost/")]
    [InlineData("http://printer.local/")]
    [InlineData("http://metadata.google.internal/")]
    [InlineData("http://sql/")]
    public void Local_host_names_are_refused(string url) => AssertRefused(url);

    [Theory]
    [InlineData("http://0.0.0.0/")]
    [InlineData("http://10.0.0.5/")]
    [InlineData("http://100.64.0.1/")]
    [InlineData("http://127.0.0.1/")]
    [InlineData("http://127.255.255.254/")]
    [InlineData("http://169.254.169.254/latest/meta-data")]
    [InlineData("http://172.16.0.1/")]
    [InlineData("http://172.31.255.255/")]
    [InlineData("http://192.168.1.1/")]
    [InlineData("http://198.18.0.1/")]
    [InlineData("http://224.0.0.1/")]
    [InlineData("http://255.255.255.255/")]
    [InlineData("http://user:pass@127.0.0.1/")]
    public void Private_ipv4_addresses_are_refused(string url) => AssertRefused(url);

    [Theory]
    [InlineData("http://2130706433/")]
    [InlineData("http://0x7f000001/")]
    [InlineData("http://0x7f.0.0.1/")]
    [InlineData("http://0177.0.0.1/")]
    [InlineData("http://127.1/")]
    [InlineData("http://127.0.0.1./")]
    [InlineData("http://%31%32%37.0.0.1/")]
    [InlineData("http://１２７.0.0.1/")]
    public void Disguised_ipv4_addresses_are_refused(string url) => AssertRefused(url);

    [Theory]
    [InlineData("http://[::]/")]
    [InlineData("http://[::1]/")]
    [InlineData("http://[::ffff:127.0.0.1]/")]
    [InlineData("http://[::ffff:a00:5]/")]
    [InlineData("http://[::127.0.0.1]/")]
    [InlineData("http://[64:ff9b::7f00:1]/")]
    [InlineData("http://[2002:7f00:1::]/")]
    [InlineData("http://[fc00::1]/")]
    [InlineData("http://[fd12:3456::1]/")]
    [InlineData("http://[fe80::1]/")]
    [InlineData("http://[ff02::1]/")]
    public void Private_ipv6_addresses_are_refused(string url) => AssertRefused(url);

    [Fact]
    public void The_length_cap_is_exact()
    {
        Assert.True(_guard.Check(UrlOfLength(Link.MaxUrlLength)).IsSuccess);
        AssertRefused(UrlOfLength(Link.MaxUrlLength + 1));
    }

    [Fact]
    public void A_url_that_grows_past_the_cap_when_escaped_is_refused()
    {
        // Each of these letters becomes six characters once escaped.
        AssertRefused("https://example.com/" + new string('é', 1000));
    }

    private static string UrlOfLength(int length) => "https://example.com/".PadRight(length, 'a');

    private void AssertRefused(string? url)
    {
        var result = _guard.Check(url);

        Assert.False(result.IsSuccess);
        Assert.False(string.IsNullOrWhiteSpace(result.Error));
    }
}
