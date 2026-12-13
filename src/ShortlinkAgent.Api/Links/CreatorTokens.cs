using System.Security.Cryptography;
using System.Text;

namespace ShortlinkAgent.Links;

/// <summary>Anonymous proof of who created a link. Visitors never sign in, so this token is their only key.</summary>
public static class CreatorTokens
{
    public const string HeaderName = "X-Creator-Token";

    public static string NewToken() => Base64Url(RandomNumberGenerator.GetBytes(32));

    public static string Hash(string token) => Base64Url(SHA256.HashData(Encoding.UTF8.GetBytes(token)));

    /// <summary>Compares in constant time so the check does not leak how much of a guess was right.</summary>
    public static bool Matches(string? token, string? expectedHash) =>
        !string.IsNullOrEmpty(token)
        && expectedHash is not null
        && CryptographicOperations.FixedTimeEquals(
            Encoding.ASCII.GetBytes(Hash(token)),
            Encoding.ASCII.GetBytes(expectedHash));

    private static string Base64Url(byte[] bytes) =>
        Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');
}
