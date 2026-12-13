namespace ShortlinkAgent.Payments;

/// <summary>What the payment buys.</summary>
public sealed record PaymentResource(Uri Url, string Description, string MimeType);
