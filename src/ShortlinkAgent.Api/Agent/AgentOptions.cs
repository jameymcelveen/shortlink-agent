using System.ComponentModel.DataAnnotations;

namespace ShortlinkAgent.Agent;

/// <summary>
/// The review agent's model and limits. In Azure the API signs in with its managed identity, so no key is set. A key
/// is only for local runs against a resource that allows keys.
/// </summary>
public sealed class AgentOptions
{
    public const string SectionName = "AzureOpenAI";

    /// <summary>The Azure OpenAI resource, such as https://my-resource.openai.azure.com/.</summary>
    public Uri? Endpoint { get; set; }

    /// <summary>The model deployment name, such as agent.</summary>
    public string? Deployment { get; set; }

    /// <summary>Optional. Leave empty to sign in with Microsoft Entra ID.</summary>
    public string? ApiKey { get; set; }

    public string TokenScope { get; set; } = "https://ai.azure.com/.default";

    /// <summary>0 makes runs repeatable for evals. Leave empty for models that do not accept it.</summary>
    [Range(0.0, 2.0)]
    public float? Temperature { get; set; }

    [Range(256, 4096)]
    public int MaxOutputTokens { get; set; } = 400;

    /// <summary>Model calls in one review. One to ask for the page, one to answer, one spare.</summary>
    [Range(1, 5)]
    public int MaxModelCalls { get; set; } = 3;

    [Range(typeof(TimeSpan), "00:00:01", "00:01:00")]
    public TimeSpan ModelTimeout { get; set; } = TimeSpan.FromSeconds(20);

    /// <summary>Agent reviews one address may ask for in a minute. Tighter than link creation, since each costs money.</summary>
    [Range(1, 1000)]
    public int ReviewsPerMinute { get; set; } = 5;

    /// <summary>Model calls the whole service may make in one UTC day. After that, links wait for a person.</summary>
    [Range(1, 1_000_000)]
    public int DailyModelCallCap { get; set; } = 300;

    [Range(typeof(TimeSpan), "00:00:01", "00:00:30")]
    public TimeSpan FetchTimeout { get; set; } = TimeSpan.FromSeconds(5);

    [Range(1024, 2 * 1024 * 1024)]
    public int FetchMaxBytes { get; set; } = 256 * 1024;

    [Range(0, 10)]
    public int FetchMaxRedirects { get; set; } = 3;

    public bool IsConfigured => Endpoint is not null && !string.IsNullOrWhiteSpace(Deployment);
}
