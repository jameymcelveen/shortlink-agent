using ShortlinkAgent.Links;

namespace ShortlinkAgent.UnitTests;

/// <summary>Hands out the given codes in order, then repeats the last one.</summary>
public sealed class FakeCodeGenerator(params string[] codes) : ICodeGenerator
{
    private int _next;

    public string Generate() => codes[Math.Min(_next++, codes.Length - 1)];
}
