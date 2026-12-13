namespace ShortlinkAgent.Payments;

/// <summary>The settlement result, base64 JSON in the PAYMENT-RESPONSE header.</summary>
public sealed record SettlementResponse(
    bool Success,
    string? ErrorReason,
    string Transaction,
    string Network,
    string Payer);
