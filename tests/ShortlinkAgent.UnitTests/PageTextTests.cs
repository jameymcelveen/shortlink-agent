using ShortlinkAgent.Agent;

namespace ShortlinkAgent.UnitTests;

public sealed class PageTextTests
{
    [Fact]
    public void Title_and_visible_text_are_kept_and_scripts_are_dropped()
    {
        const string html = """
            <html><head><title> Docs &amp; Guides </title><style>p{}</style></head>
            <body><script>alert('x')</script><h1>Getting  started</h1><p>Run the <b>first</b> command.</p><!-- hidden --></body></html>
            """;

        var (title, text) = PageText.Extract(html, 500);

        Assert.Equal("Docs & Guides", title);
        Assert.Equal("Getting started Run the first command.", text);
    }

    [Fact]
    public void Text_is_cut_to_the_limit()
    {
        var (_, text) = PageText.Extract("<p>" + new string('a', 5000) + "</p>", 100);

        Assert.Equal(100, text.Length);
    }

    [Fact]
    public void A_page_without_a_title_has_none() => Assert.Null(PageText.Extract("<p>hi</p>", 100).Title);
}
