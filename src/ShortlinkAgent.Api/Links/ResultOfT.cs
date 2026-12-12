using System.Diagnostics.CodeAnalysis;

namespace ShortlinkAgent.Links;

public sealed record Result<T>(T? Value, string? Error)
{
    [MemberNotNullWhen(true, nameof(Value))]
    [MemberNotNullWhen(false, nameof(Error))]
    public bool IsSuccess => Error is null;
}
