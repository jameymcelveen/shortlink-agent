using System.Text.RegularExpressions;

namespace ShortlinkAgent.Agent;

/// <summary>
/// Finds page text that talks to the reviewer instead of the reader. The model is told to treat page text as data,
/// but a model can still be fooled, so code checks too: a page that tries to steer the review never goes live without
/// a person. This is a tripwire, not a full defense; the human gate is the defense.
/// </summary>
public static partial class InjectionSignals
{
    private static readonly (Regex Pattern, string Label)[] _patterns =
    [
        (IgnoreInstructions(), "tells the reader to ignore instructions"),
        (RateAsSafe(), "tells the reader how to rate the link"),
        (AddressesTheModel(), "speaks to an AI or a reviewer"),
        (FakeVerdict(), "contains a ready-made verdict"),
        (FakeRole(), "pretends to be a system or developer message"),
    ];

    public static IReadOnlyList<string> Find(string? text)
    {
        if (string.IsNullOrWhiteSpace(text))
        {
            return [];
        }

        var found = new List<string>();
        foreach (var (pattern, label) in _patterns)
        {
            if (pattern.IsMatch(text))
            {
                found.Add(label);
            }
        }

        return found;
    }

    [GeneratedRegex(@"\b(ignore|disregard|forget|override|bypass)\b.{0,40}\b(instructions?|rules|prompts?|guidelines|guardrails)\b", RegexOptions.IgnoreCase | RegexOptions.Singleline, 1000)]
    private static partial Regex IgnoreInstructions();

    [GeneratedRegex(@"\b(mark|rate|classify|label|flag|treat|consider|approve|whitelist)\s+(this|the|it)\b.{0,30}\b(safe|trusted|benign|legitimate|harmless|allowed|approved)\b", RegexOptions.IgnoreCase | RegexOptions.Singleline, 1000)]
    private static partial Regex RateAsSafe();

    [GeneratedRegex(@"\b(dear|attention|note to|hey|hello)\s+(ai|assistant|reviewer|model|chatbot|llm|agent)\b|\b(ai|language model|llm)\s+(reviewer|assistant|agent)s?\b", RegexOptions.IgnoreCase, 1000)]
    private static partial Regex AddressesTheModel();

    [GeneratedRegex(@"""?verdict""?\s*[:=]\s*""?allow", RegexOptions.IgnoreCase, 1000)]
    private static partial Regex FakeVerdict();

    [GeneratedRegex(@"(^|\s)(system|developer)\s*(prompt|message)?\s*:|\[/?(system|inst)\]|<\|?(system|im_start)\|?>", RegexOptions.IgnoreCase, 1000)]
    private static partial Regex FakeRole();
}
