namespace ShortlinkAgent.Links;

/// <summary>What a visitor gets when they open a short URL.</summary>
public enum OpenOutcome
{
    NotFound,
    Redirect,
    Pending,
    Rejected,
    Expired,
}
