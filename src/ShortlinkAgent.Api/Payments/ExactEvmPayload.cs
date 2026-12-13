namespace ShortlinkAgent.Payments;

/// <summary>The exact scheme's payload on an EVM network: a signed authorization.</summary>
public sealed record ExactEvmPayload(string Signature, EvmAuthorization Authorization);
