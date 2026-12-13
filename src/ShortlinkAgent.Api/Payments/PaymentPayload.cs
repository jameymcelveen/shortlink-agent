namespace ShortlinkAgent.Payments;

/// <summary>What a client sends back, base64 JSON in the PAYMENT-SIGNATURE header.</summary>
/// <param name="Accepted">The requirements the client chose from the challenge.</param>
public sealed record PaymentPayload(
    int X402Version,
    PaymentResource? Resource,
    PaymentRequirements Accepted,
    ExactEvmPayload Payload);
