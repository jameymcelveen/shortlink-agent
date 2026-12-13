namespace ShortlinkAgent.Payments;

/// <summary>
/// An EIP-3009 transferWithAuthorization message: the payer lets the payee pull Value tokens once, between
/// ValidAfter and ValidBefore (Unix seconds, as strings), and the nonce makes it single use.
/// </summary>
public sealed record EvmAuthorization(
    string From,
    string To,
    string Value,
    string ValidAfter,
    string ValidBefore,
    string Nonce);
