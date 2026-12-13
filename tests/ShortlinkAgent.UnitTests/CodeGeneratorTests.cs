using ShortlinkAgent.Links;

namespace ShortlinkAgent.UnitTests;

public sealed class CodeGeneratorTests
{
    private readonly CodeGenerator _generator = new();

    [Fact]
    public void Codes_have_the_right_length_and_alphabet_and_no_blocked_substring()
    {
        // Without the blocklist filter, a run this size would contain dozens of blocked codes.
        for (var i = 0; i < 20_000; i++)
        {
            var code = _generator.Generate();

            Assert.Equal(CodeRules.Length, code.Length);
            Assert.All(code, letter => Assert.Contains(letter, CodeRules.Alphabet));
            Assert.DoesNotContain(CodeRules.Blocklist, blocked => code.Contains(blocked, StringComparison.Ordinal));
        }
    }

    [Fact]
    public void Codes_do_not_repeat_in_a_small_run()
    {
        // 20^7 is 1.28 billion codes, so a repeat among 100 points to a broken generator.
        var codes = Enumerable.Range(0, 100).Select(_ => _generator.Generate()).ToHashSet();

        Assert.Equal(100, codes.Count);
    }

    [Fact]
    public void The_alphabet_has_no_vowels() =>
        Assert.DoesNotContain(CodeRules.Alphabet, letter => "AEIOUY".Contains(letter, StringComparison.Ordinal));

    [Fact]
    public void Every_blocked_string_could_appear_in_a_code() =>
        Assert.All(CodeRules.Blocklist, blocked => Assert.All(blocked, letter => Assert.Contains(letter, CodeRules.Alphabet)));

    [Theory]
    [InlineData("BCDFGHJ", true)]
    [InlineData("FCKBBBB", false)]
    [InlineData("BBFCKBB", false)]
    [InlineData("BBBBFCK", false)]
    public void A_blocked_string_is_caught_anywhere_in_a_code(string code, bool allowed) =>
        Assert.Equal(allowed, CodeRules.IsAllowed(code));
}
