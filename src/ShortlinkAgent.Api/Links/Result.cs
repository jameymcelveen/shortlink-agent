namespace ShortlinkAgent.Links;

/// <summary>Creates results for outcomes a caller should expect, such as a refused URL.</summary>
public static class Result
{
    public static Result<T> Success<T>(T value) => new(value, null);

    public static Result<T> Failure<T>(string error) => new(default, error);
}
