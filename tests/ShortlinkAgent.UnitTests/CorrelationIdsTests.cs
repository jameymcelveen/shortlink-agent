using ShortlinkAgent.Api;

namespace ShortlinkAgent.UnitTests;

public sealed class CorrelationIdsTests
{
    private static string Fresh() => "fresh-id";

    [Fact]
    public void A_valid_header_wins_and_sets_no_cookie() =>
        Assert.Equal(("browser-id", false), CorrelationIds.Choose("browser-id", "session-id", Fresh));

    [Fact]
    public void Without_a_header_the_session_cookie_is_used() =>
        Assert.Equal(("session-id", false), CorrelationIds.Choose("", "session-id", Fresh));

    [Fact]
    public void An_invalid_header_falls_back_to_the_cookie() =>
        Assert.Equal(("session-id", false), CorrelationIds.Choose("has:colon", "session-id", Fresh));

    [Fact]
    public void With_neither_a_new_id_is_made_and_stored_in_the_cookie() =>
        Assert.Equal(("fresh-id", true), CorrelationIds.Choose(null, null, Fresh));

    [Fact]
    public void A_bad_cookie_is_replaced() =>
        Assert.Equal(("fresh-id", true), CorrelationIds.Choose(null, "bad cookie", Fresh));

    [Fact]
    public void New_ids_are_ids_QikLog_accepts() => Assert.True(QikLogOptions.IsCorrelationId(CorrelationIds.NewId()));
}
