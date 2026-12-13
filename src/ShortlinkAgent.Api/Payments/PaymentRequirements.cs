namespace ShortlinkAgent.Payments;

/// <summary>One way to pay, as listed in a challenge's accepts list (x402 v2).</summary>
/// <param name="Amount">The price in the asset's smallest unit, as a string so it never loses precision.</param>
public sealed record PaymentRequirements(
    string Scheme,
    string Network,
    string Amount,
    string Asset,
    string PayTo,
    int MaxTimeoutSeconds,
    IReadOnlyDictionary<string, string>? Extra);
