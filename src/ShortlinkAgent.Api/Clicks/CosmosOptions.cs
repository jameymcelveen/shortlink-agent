using System.ComponentModel.DataAnnotations;

namespace ShortlinkAgent.Clicks;

public sealed class CosmosOptions
{
    public const string SectionName = "Cosmos";

    [Required]
    public string ConnectionString { get; set; } = "";

    [Required]
    public string DatabaseName { get; set; } = "shortlinks";

    [Required]
    public string ContainerName { get; set; } = "clicks";

    /// <summary>True for the local emulator, which needs gateway mode and a fixed endpoint.</summary>
    public bool IsEmulator { get; set; }
}
