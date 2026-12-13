namespace ShortlinkAgent.Payments;

/// <summary>Error codes from the x402 v2 specification, plus the nonce code its EVM facilitator uses.</summary>
public static class PaymentErrors
{
    public const string Required = "PAYMENT-SIGNATURE header is required";
    public const string InvalidPayload = "invalid_payload";
    public const string InvalidVersion = "invalid_x402_version";
    public const string InvalidScheme = "invalid_scheme";
    public const string InvalidNetwork = "invalid_network";
    public const string InvalidRequirements = "invalid_payment_requirements";
    public const string ValueMismatch = "invalid_exact_evm_payload_authorization_value_mismatch";
    public const string RecipientMismatch = "invalid_exact_evm_payload_recipient_mismatch";
    public const string NotYetValid = "invalid_exact_evm_payload_authorization_valid_after";
    public const string Expired = "invalid_exact_evm_payload_authorization_valid_before";
    public const string InvalidSignature = "invalid_exact_evm_payload_signature";
    public const string NonceUsed = "invalid_exact_evm_nonce_already_used";
}
