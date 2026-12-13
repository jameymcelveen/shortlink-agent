using System.ComponentModel.DataAnnotations;

namespace ShortlinkAgent.Payments;

/// <summary>
/// Settings for the x402 paid endpoint. The demo only runs on a testnet: any other network fails at start-up, so a
/// configuration mistake can never ask a visitor for real money.
/// </summary>
public sealed class X402Options
{
    public const string SectionName = "X402";

    /// <summary>Base Sepolia, the only network this demo accepts (CAIP-2 id).</summary>
    public const string BaseSepolia = "eip155:84532";

    /// <summary>Testnets the demo may quote on. Mainnets are left out on purpose.</summary>
    public static IReadOnlyList<string> TestnetNetworks { get; } = [BaseSepolia];

    /// <summary>The network to quote on, as a CAIP-2 id.</summary>
    [Required]
    public string Network { get; set; } = BaseSepolia;

    /// <summary>The token contract the price is in. Defaults to Circle's USDC on Base Sepolia.</summary>
    [Required]
    [RegularExpression(EvmFormats.Address)]
    public string Asset { get; set; } = "0x036CbD53842c5426634e7929541eC2318f3dCF7e";

    /// <summary>The token's EIP-712 domain name and version, which a wallet needs to sign.</summary>
    [Required]
    public string AssetName { get; set; } = "USDC";

    [Required]
    public string AssetVersion { get; set; } = "2";

    /// <summary>The address that would receive the payment. A public address, never a key.</summary>
    [Required]
    [RegularExpression(EvmFormats.Address)]
    public string PayTo { get; set; } = string.Empty;

    /// <summary>Price of one paid link in the asset's smallest unit. USDC has 6 decimals, so 1000 is 0.001 USDC.</summary>
    [Required]
    [RegularExpression("^[1-9][0-9]{0,17}$")]
    public string Price { get; set; } = "1000";

    /// <summary>The longest a signed payment may stay valid.</summary>
    [Range(10, 600)]
    public int MaxTimeoutSeconds { get; set; } = 60;

    public bool IsTestnet => TestnetNetworks.Contains(Network, StringComparer.Ordinal);
}
