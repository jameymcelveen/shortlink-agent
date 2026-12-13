using System.Globalization;
using System.Net;
using System.Net.Http.Json;
using System.Security.Cryptography;
using Reqnroll;
using ShortlinkAgent.Links;
using ShortlinkAgent.Payments;

namespace ShortlinkAgent.Scenarios;

[Binding]
public sealed class PaymentSteps(ApiDriver api)
{
    private const string _wallet = "0x857b06519E91e3A54538791bDbb0E22373e36b66";

    private HttpResponseMessage? _response;
    private string? _payment;

    private HttpResponseMessage Response => _response ?? throw new InvalidOperationException("No request was sent yet.");

    private string Payment => _payment ?? throw new InvalidOperationException("No payment was signed yet.");

    [When("an agent asks for a paid link to {string} without paying")]
    public async Task AskWithoutPayingAsync(string url) => _response = await PostAsync(url, payment: null);

    [Given("an agent has paid for a link to {string}")]
    [When("an agent pays the quoted price and asks for a paid link to {string}")]
    public async Task PayAndAskAsync(string url)
    {
        _payment = await SignAsync(amount => amount, TimeSpan.FromSeconds(60));
        _response = await PostAsync(url, _payment);
    }

    [When("an agent pays the quoted price and asks for a reviewed paid link to {string}")]
    public async Task PayAndAskReviewedAsync(string url)
    {
        _payment = await SignAsync(amount => amount, TimeSpan.FromSeconds(60));
        _response = await PostAsync(url, _payment, review: true);
    }

    [When("the agent sends the same payment again for {string}")]
    [When("the agent asks for a paid link to {string} with that payment")]
    public async Task SendSamePaymentAsync(string url) => _response = await PostAsync(url, Payment);

    [When("an agent pays less than the quoted price for a link to {string}")]
    public async Task UnderpayAsync(string url)
    {
        _payment = await SignAsync(amount => (long.Parse(amount, CultureInfo.InvariantCulture) - 1).ToString(CultureInfo.InvariantCulture), TimeSpan.FromSeconds(60));
        _response = await PostAsync(url, _payment);
    }

    [Given("an agent signed a payment that is no longer valid")]
    public async Task SignExpiredAsync() => _payment = await SignAsync(amount => amount, TimeSpan.FromSeconds(-5));

    [When("an agent sends a payment header that is not base64 JSON")]
    public async Task SendGarbageAsync() => _response = await PostAsync("https://example.com/garbage", "not a payment!");

    [Then("the response status is {int}")]
    public void ThenStatus(int status) => Assert.Equal((HttpStatusCode)status, Response.StatusCode);

    [Then("the PAYMENT-REQUIRED header asks for the exact scheme on network {string}")]
    public void ThenChallengeNetwork(string network)
    {
        var requirements = Assert.Single(Challenge().Accepts);
        Assert.Equal("exact", requirements.Scheme);
        Assert.Equal(network, requirements.Network);
    }

    [Then("the challenge names the configured price, asset and payee")]
    public void ThenChallengePrice()
    {
        var challenge = Challenge();
        var requirements = Assert.Single(challenge.Accepts);
        Assert.Equal(2, challenge.X402Version);
        Assert.Equal(new Uri("http://localhost/x402/links"), challenge.Resource.Url);
        Assert.Equal("1000", requirements.Amount);
        Assert.Equal("0x036CbD53842c5426634e7929541eC2318f3dCF7e", requirements.Asset);
        Assert.Equal("0x0000000000000000000000000000000000000402", requirements.PayTo);
    }

    [Then("the PAYMENT-RESPONSE header shows a settled payment from the agent's wallet")]
    public void ThenSettled()
    {
        var settlement = X402Headers.Decode<SettlementResponse>(Header(X402Headers.PaymentResponse));
        Assert.NotNull(settlement);
        Assert.True(settlement.Success);
        Assert.Equal(_wallet, settlement.Payer);
        Assert.StartsWith("simulated:", settlement.Transaction, StringComparison.Ordinal);
    }

    [Then("the paid link redirects to {string}")]
    public async Task ThenRedirectsAsync(string url)
    {
        var link = await Response.Content.ReadFromJsonAsync<CreateLinkResult>();
        Assert.NotNull(link);
        var open = await api.Client.GetAsync(new Uri($"/{link.Code}", UriKind.Relative));
        Assert.Equal(HttpStatusCode.Redirect, open.StatusCode);
        Assert.Equal(new Uri(url), open.Headers.Location);
    }

    [Then("the challenge explains the payment was already used")]
    public void ThenNonceUsed() => Assert.Equal(PaymentErrors.NonceUsed, Challenge().Error);

    [Then("the challenge explains the amount does not match")]
    public void ThenValueMismatch() => Assert.Equal(PaymentErrors.ValueMismatch, Challenge().Error);

    [Then("the challenge explains the payment has expired")]
    public void ThenExpired() => Assert.Equal(PaymentErrors.Expired, Challenge().Error);

    [Then("no link was created")]
    public void ThenNoLink() => Assert.Equal(0, api.Links.Count);

    [Then("no payment was settled")]
    public async Task ThenNotSettledAsync()
    {
        Assert.False(Response.Headers.Contains(X402Headers.PaymentResponse));
        Assert.NotEmpty(await Response.Content.ReadAsStringAsync());
    }

    [Then("the same payment still works for {string}")]
    public async Task ThenPaymentStillWorksAsync(string url)
    {
        _response = await PostAsync(url, Payment);
        Assert.Equal(HttpStatusCode.Created, _response.StatusCode);
        Assert.True(_response.Headers.Contains(X402Headers.PaymentResponse));
    }

    private PaymentRequired Challenge()
    {
        var challenge = X402Headers.Decode<PaymentRequired>(Header(X402Headers.PaymentRequired));
        Assert.NotNull(challenge);
        return challenge;
    }

    private string Header(string name) =>
        Assert.Single(Response.Headers.TryGetValues(name, out var values) ? values : []);

    /// <summary>Plays the agent's wallet: reads the challenge, then signs an authorization for it.</summary>
    private async Task<string> SignAsync(Func<string, string> value, TimeSpan validFor)
    {
        var unpaid = await PostAsync("https://example.com/quote", payment: null);
        var challenge = X402Headers.Decode<PaymentRequired>(Assert.Single(unpaid.Headers.GetValues(X402Headers.PaymentRequired)));
        Assert.NotNull(challenge);
        var accepted = Assert.Single(challenge.Accepts);
        var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        var authorization = new EvmAuthorization(
            _wallet,
            accepted.PayTo,
            value(accepted.Amount),
            (now - 600).ToString(CultureInfo.InvariantCulture),
            (now + (long)validFor.TotalSeconds).ToString(CultureInfo.InvariantCulture),
            "0x" + Convert.ToHexStringLower(RandomNumberGenerator.GetBytes(32)));
        var signature = "0x" + Convert.ToHexStringLower(RandomNumberGenerator.GetBytes(65));
        return X402Headers.Encode(new PaymentPayload(2, challenge.Resource, accepted, new ExactEvmPayload(signature, authorization)));
    }

    private async Task<HttpResponseMessage> PostAsync(string url, string? payment, bool review = false)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, "/x402/links") { Content = JsonContent.Create(new { url, review }) };
        if (payment is not null)
        {
            request.Headers.TryAddWithoutValidation(X402Headers.PaymentSignature, payment);
        }

        return await api.Client.SendAsync(request);
    }
}
