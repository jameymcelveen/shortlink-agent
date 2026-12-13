namespace ShortlinkAgent.Payments;

/// <param name="InvalidReason">An x402 error code such as invalid_exact_evm_payload_authorization_value_mismatch.</param>
public sealed record VerifyResult(bool IsValid, string? InvalidReason, string Payer)
{
    public static VerifyResult Valid(string payer) => new(true, null, payer);

    public static VerifyResult Invalid(string reason, string payer) => new(false, reason, payer);
}
