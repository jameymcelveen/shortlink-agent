namespace ShortlinkAgent.Payments;

/// <summary>
/// Checks and settles x402 payments. The flow is verify, run the work, then settle only if the work succeeded, or
/// release so the same signed payment can be used again.
/// </summary>
public interface IPaymentFacilitator
{
    /// <summary>A short, honest name for what settles payments, shown in the challenge.</summary>
    string Name { get; }

    /// <summary>Checks the payment against the requirements and holds its nonce so it cannot be spent twice at once.</summary>
    Task<VerifyResult> VerifyAsync(PaymentPayload payment, PaymentRequirements requirements, CancellationToken cancellationToken);

    Task<SettlementResponse> SettleAsync(PaymentPayload payment, PaymentRequirements requirements, CancellationToken cancellationToken);

    /// <summary>Lets go of a verified payment that was not settled, because the work failed.</summary>
    Task ReleaseAsync(PaymentPayload payment, CancellationToken cancellationToken);
}
