using System.Text;
using System.Text.Json;

namespace ShortlinkAgent.Payments;

/// <summary>The three x402 HTTP headers and their base64 JSON encoding.</summary>
public static class X402Headers
{
    public const string PaymentRequired = "PAYMENT-REQUIRED";
    public const string PaymentSignature = "PAYMENT-SIGNATURE";
    public const string PaymentResponse = "PAYMENT-RESPONSE";

    private static readonly JsonSerializerOptions _json = new(JsonSerializerDefaults.Web)
    {
        DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull,
    };

    public static string Encode<T>(T value) => Convert.ToBase64String(JsonSerializer.SerializeToUtf8Bytes(value, _json));

    /// <summary>Reads a header value. Returns null for anything that is not base64 JSON of the right shape.</summary>
    public static T? Decode<T>(string? header)
        where T : class
    {
        if (string.IsNullOrWhiteSpace(header) || header.Length > 16_384)
        {
            return null;
        }

        var bytes = new byte[header.Length];
        if (!Convert.TryFromBase64String(header.Trim(), bytes, out var written))
        {
            return null;
        }

        try
        {
            return JsonSerializer.Deserialize<T>(Encoding.UTF8.GetString(bytes, 0, written), _json);
        }
        catch (JsonException)
        {
            return null;
        }
    }
}
