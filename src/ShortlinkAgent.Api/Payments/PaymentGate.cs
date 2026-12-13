using Microsoft.Extensions.Options;
using ShortlinkAgent.Links;

namespace ShortlinkAgent.Payments;

/// <summary>Builds the price list for the paid endpoint and reads the payment a client sends.</summary>
public sealed class PaymentGate
{
    public const string PaidLinksPath = "/x402/links";

    private readonly X402Options _options;
    private readonly Uri _resource;
    private readonly IPaymentFacilitator _facilitator;

    public PaymentGate(IOptions<X402Options> options, IOptions<ShortLinkOptions> links, IPaymentFacilitator facilitator)
    {
        ArgumentNullException.ThrowIfNull(options);
        ArgumentNullException.ThrowIfNull(links);
        _options = options.Value;
        _resource = new Uri(links.Value.PublicBaseUrl!, PaidLinksPath);
        _facilitator = facilitator;
    }

    public PaymentRequirements Requirements => new(
        "exact",
        _options.Network,
        _options.Price,
        _options.Asset,
        _options.PayTo,
        _options.MaxTimeoutSeconds,
        new Dictionary<string, string>
        {
            ["name"] = _options.AssetName,
            ["version"] = _options.AssetVersion,
            ["facilitator"] = _facilitator.Name,
        });

    public PaymentRequired Challenge(string error) => new(
        2,
        error,
        new PaymentResource(_resource, "One short link, paid per call. Testnet only: no real money moves.", "application/json"),
        [Requirements]);
}
