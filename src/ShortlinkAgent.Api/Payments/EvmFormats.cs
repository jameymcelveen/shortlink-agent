using System.Text.RegularExpressions;

namespace ShortlinkAgent.Payments;

/// <summary>Shapes of the hex strings an EVM payment carries.</summary>
public static partial class EvmFormats
{
    public const string Address = "^0x[0-9a-fA-F]{40}$";

    /// <summary>An EIP-3009 nonce is 32 bytes.</summary>
    public const string Nonce = "^0x[0-9a-fA-F]{64}$";

    /// <summary>An ECDSA signature is 65 bytes.</summary>
    public const string Signature = "^0x[0-9a-fA-F]{130}$";

    public static bool IsAddress(string? value) => value is not null && AddressPattern().IsMatch(value);

    public static bool IsNonce(string? value) => value is not null && NoncePattern().IsMatch(value);

    public static bool IsSignature(string? value) => value is not null && SignaturePattern().IsMatch(value);

    [GeneratedRegex(Address)]
    private static partial Regex AddressPattern();

    [GeneratedRegex(Nonce)]
    private static partial Regex NoncePattern();

    [GeneratedRegex(Signature)]
    private static partial Regex SignaturePattern();
}
