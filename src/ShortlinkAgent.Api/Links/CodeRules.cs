namespace ShortlinkAgent.Links;

/// <summary>What a short code may look like. No vowels and no Y, so a code cannot spell a word.</summary>
public static class CodeRules
{
    public const int Length = 7;

    public const string Alphabet = "BCDFGHJKLMNPQRSTVWXZ";

    /// <summary>Consonant-only strings that people still read as something rude or hateful.</summary>
    public static IReadOnlyList<string> Blocklist { get; } =
        ["BTCH", "CNT", "DCK", "FCK", "FGT", "FKN", "KKK", "NGR", "NGGR", "SHT", "WTF", "XXX"];

    public static bool IsAllowed(string code) =>
        !Blocklist.Any(blocked => code.Contains(blocked, StringComparison.Ordinal));
}
