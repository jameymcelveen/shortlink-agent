using System.ComponentModel.DataAnnotations;
using ShortlinkAgent.Payments;

namespace ShortlinkAgent.UnitTests;

public sealed class X402Tests
{
    [Theory]
    [InlineData("eip155:84532", true)]
    [InlineData("eip155:8453", false)]
    [InlineData("eip155:1", false)]
    public void Only_a_testnet_is_allowed(string network, bool allowed) =>
        Assert.Equal(allowed, new X402Options { Network = network }.IsTestnet);

    [Theory]
    [InlineData("1000", true)]
    [InlineData("0", false)]
    [InlineData("-5", false)]
    [InlineData("0.001", false)]
    public void The_price_is_a_positive_whole_number_of_base_units(string price, bool valid)
    {
        var options = new X402Options { PayTo = "0x0000000000000000000000000000000000000402", Price = price };

        Assert.Equal(valid, Validator.TryValidateObject(options, new ValidationContext(options), null, validateAllProperties: true));
    }

    [Fact]
    public void A_header_round_trips_as_base64_json()
    {
        var settlement = new SettlementResponse(true, null, "simulated:0x01", X402Options.BaseSepolia, "0xabc");

        var header = X402Headers.Encode(settlement);

        Assert.Equal(settlement, X402Headers.Decode<SettlementResponse>(header));
        Assert.Contains("\"success\":true", System.Text.Encoding.UTF8.GetString(Convert.FromBase64String(header)), StringComparison.Ordinal);
    }

    [Theory]
    [InlineData("")]
    [InlineData("not base64!")]
    [InlineData("bm90IGpzb24=")]
    public void A_header_that_is_not_base64_json_reads_as_nothing(string header) =>
        Assert.Null(X402Headers.Decode<PaymentPayload>(header));
}
