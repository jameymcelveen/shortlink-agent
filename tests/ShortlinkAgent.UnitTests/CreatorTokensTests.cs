using ShortlinkAgent.Links;

namespace ShortlinkAgent.UnitTests;

public sealed class CreatorTokensTests
{
    [Fact]
    public void A_token_matches_only_its_own_hash()
    {
        var token = CreatorTokens.NewToken();
        var other = CreatorTokens.NewToken();

        Assert.NotEqual(token, other);
        Assert.True(CreatorTokens.Matches(token, CreatorTokens.Hash(token)));
        Assert.False(CreatorTokens.Matches(other, CreatorTokens.Hash(token)));
        Assert.False(CreatorTokens.Matches(token, null));
        Assert.False(CreatorTokens.Matches(null, CreatorTokens.Hash(token)));
    }

    [Fact]
    public void Tokens_are_long_and_safe_in_a_header() =>
        Assert.Matches("^[A-Za-z0-9_-]{43}$", CreatorTokens.NewToken());
}
