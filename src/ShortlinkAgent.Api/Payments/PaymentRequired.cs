namespace ShortlinkAgent.Payments;

/// <summary>The challenge a 402 carries, base64 JSON in the PAYMENT-REQUIRED header.</summary>
public sealed record PaymentRequired(
    int X402Version,
    string Error,
    PaymentResource Resource,
    IReadOnlyList<PaymentRequirements> Accepts);
