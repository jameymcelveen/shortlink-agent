using System.Globalization;
using Microsoft.Extensions.Logging.Abstractions;
using ShortlinkAgent.Payments;

namespace ShortlinkAgent.UnitTests;

public sealed class SimulatedFacilitatorTests
{
    private const string _payTo = "0x0000000000000000000000000000000000000402";
    private const string _wallet = "0x857b06519E91e3A54538791bDbb0E22373e36b66";
    private const string _nonce = "0xf3746613c2d920b5fdabc0856f2aeb2d4f88ee6037b8cc5d04a71a4462f13480";

    private static readonly PaymentRequirements _requirements = new(
        "exact",
        X402Options.BaseSepolia,
        "1000",
        "0x036CbD53842c5426634e7929541eC2318f3dCF7e",
        _payTo,
        60,
        null);

    private readonly SettableTimeProvider _time = new();
    private readonly SimulatedFacilitator _facilitator;

    public SimulatedFacilitatorTests() => _facilitator = new SimulatedFacilitator(_time, NullLogger<SimulatedFacilitator>.Instance);

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    [Fact]
    public async Task A_matching_payment_is_valid_and_settles_once()
    {
        var payment = Payment();

        var verify = await _facilitator.VerifyAsync(payment, _requirements, Token);
        var first = await _facilitator.SettleAsync(payment, _requirements, Token);
        var second = await _facilitator.SettleAsync(payment, _requirements, Token);

        Assert.True(verify.IsValid);
        Assert.Equal(_wallet, verify.Payer);
        Assert.True(first.Success);
        Assert.Equal($"simulated:{_nonce}", first.Transaction);
        Assert.False(second.Success);
    }

    [Fact]
    public async Task A_nonce_cannot_be_verified_twice()
    {
        await _facilitator.VerifyAsync(Payment(), _requirements, Token);

        var again = await _facilitator.VerifyAsync(Payment(), _requirements, Token);

        Assert.Equal(PaymentErrors.NonceUsed, again.InvalidReason);
    }

    [Fact]
    public async Task A_released_payment_can_be_used_again()
    {
        await _facilitator.VerifyAsync(Payment(), _requirements, Token);
        await _facilitator.ReleaseAsync(Payment(), Token);

        var again = await _facilitator.VerifyAsync(Payment(), _requirements, Token);

        Assert.True(again.IsValid);
    }

    [Fact]
    public async Task A_settled_payment_is_not_released()
    {
        await _facilitator.VerifyAsync(Payment(), _requirements, Token);
        await _facilitator.SettleAsync(Payment(), _requirements, Token);
        await _facilitator.ReleaseAsync(Payment(), Token);

        var again = await _facilitator.VerifyAsync(Payment(), _requirements, Token);

        Assert.Equal(PaymentErrors.NonceUsed, again.InvalidReason);
    }

    [Theory]
    [InlineData("value", "999", PaymentErrors.ValueMismatch)]
    [InlineData("value", "1001", PaymentErrors.ValueMismatch)]
    [InlineData("to", "0x1111111111111111111111111111111111111111", PaymentErrors.RecipientMismatch)]
    [InlineData("network", "eip155:8453", PaymentErrors.InvalidNetwork)]
    [InlineData("scheme", "upto", PaymentErrors.InvalidScheme)]
    [InlineData("payTo", "0x1111111111111111111111111111111111111111", PaymentErrors.InvalidRequirements)]
    [InlineData("signature", "0x1234", PaymentErrors.InvalidSignature)]
    [InlineData("nonce", "0x12", PaymentErrors.InvalidPayload)]
    [InlineData("from", "not an address", PaymentErrors.InvalidPayload)]
    [InlineData("version", "1", PaymentErrors.InvalidVersion)]
    public async Task A_payment_that_does_not_match_is_refused(string field, string value, string reason)
    {
        var result = await _facilitator.VerifyAsync(Payment(field, value), _requirements, Token);

        Assert.False(result.IsValid);
        Assert.Equal(reason, result.InvalidReason);
    }

    [Theory]
    [InlineData(-600, -1, PaymentErrors.Expired)]
    [InlineData(120, 150, PaymentErrors.NotYetValid)]
    [InlineData(-600, 3600, PaymentErrors.InvalidPayload)]
    [InlineData(100, 20, PaymentErrors.InvalidPayload)]
    public async Task A_payment_outside_its_window_is_refused(int afterSeconds, int beforeSeconds, string reason)
    {
        var now = _time.Now.ToUnixTimeSeconds();
        var payment = Payment(validAfter: now + afterSeconds, validBefore: now + beforeSeconds);

        var result = await _facilitator.VerifyAsync(payment, _requirements, Token);

        Assert.Equal(reason, result.InvalidReason);
    }

    private PaymentPayload Payment(string? field = null, string? value = null, long? validAfter = null, long? validBefore = null)
    {
        var now = _time.Now.ToUnixTimeSeconds();
        var accepted = field switch
        {
            "network" => _requirements with { Network = value! },
            "scheme" => _requirements with { Scheme = value! },
            "payTo" => _requirements with { PayTo = value! },
            _ => _requirements,
        };
        var authorization = new EvmAuthorization(
            field == "from" ? value! : _wallet,
            field == "to" ? value! : _payTo,
            field == "value" ? value! : "1000",
            (validAfter ?? now - 600).ToString(CultureInfo.InvariantCulture),
            (validBefore ?? now + 50).ToString(CultureInfo.InvariantCulture),
            field == "nonce" ? value! : _nonce);
        var signature = field == "signature" ? value! : "0x" + new string('a', 130);
        var version = field == "version" ? int.Parse(value!, CultureInfo.InvariantCulture) : 2;
        return new PaymentPayload(version, null, accepted, new ExactEvmPayload(signature, authorization));
    }
}
