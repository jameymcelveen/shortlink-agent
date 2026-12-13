using Microsoft.AspNetCore.Http.HttpResults;
using ShortlinkAgent.Links;
using ShortlinkAgent.Payments;

namespace ShortlinkAgent.Api;

public static class PaymentEndpoints
{
    public static void MapPaymentEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapPost(PaymentGate.PaidLinksPath, CreatePaidAsync).WithName("CreatePaidLink").WithTags("Payments")
            .WithSummary("Create a short link, paid per call with x402 (testnet)")
            .WithDescription(
                "Without a PAYMENT-SIGNATURE header the answer is 402 with a PAYMENT-REQUIRED header that quotes the price. " +
                "Send a signed payment to create the link. The payment is settled only when the link goes live; a pending link is free. " +
                "Testnet only, with a simulated facilitator: no real money moves.");
    }

    private static async Task<Results<Created<CreateLinkResult>, ProblemHttpResult>> CreatePaidAsync(
        CreateLinkRequest request,
        PaymentGate gate,
        IPaymentFacilitator facilitator,
        ILinkService links,
        ReviewRateLimit reviewLimit,
        HttpContext context,
        CancellationToken cancellationToken)
    {
        var header = context.Request.Headers[X402Headers.PaymentSignature].ToString();
        if (string.IsNullOrEmpty(header))
        {
            return Challenge(context, gate, PaymentErrors.Required, "This endpoint is paid. Read the PAYMENT-REQUIRED header, pay, and send the payment as PAYMENT-SIGNATURE.");
        }

        var payment = X402Headers.Decode<PaymentPayload>(header);
        if (payment?.Accepted is null || payment.Payload?.Authorization is null)
        {
            return TypedResults.Problem(
                "The PAYMENT-SIGNATURE header must be base64 JSON of an x402 version 2 payment payload.",
                statusCode: StatusCodes.Status400BadRequest);
        }

        var requirements = gate.Requirements;
        var verify = await facilitator.VerifyAsync(payment, requirements, cancellationToken);
        if (!verify.IsValid)
        {
            return Challenge(context, gate, verify.InvalidReason!, $"The payment was refused: {verify.InvalidReason}.");
        }

        var settled = false;
        try
        {
            var created = await LinkEndpoints.CreateAsync(request, links, reviewLimit, context, cancellationToken);
            if (created.Result is not Created<CreateLinkResult> { Value.Status: LinkStatus.Live })
            {
                // Only a link that goes live is charged. A refused, failed or pending link is free, and the same
                // payment can be used again.
                return created;
            }

            var settlement = await facilitator.SettleAsync(payment, requirements, CancellationToken.None);
            settled = settlement.Success;
            context.Response.Headers[X402Headers.PaymentResponse] = X402Headers.Encode(settlement);
            return settlement.Success
                ? created
                : TypedResults.Problem($"The payment could not be settled: {settlement.ErrorReason}.", statusCode: StatusCodes.Status402PaymentRequired);
        }
        finally
        {
            if (!settled)
            {
                await facilitator.ReleaseAsync(payment, CancellationToken.None);
            }
        }
    }

    private static ProblemHttpResult Challenge(HttpContext context, PaymentGate gate, string error, string detail)
    {
        context.Response.Headers[X402Headers.PaymentRequired] = X402Headers.Encode(gate.Challenge(error));
        return TypedResults.Problem(detail, statusCode: StatusCodes.Status402PaymentRequired, title: "Payment required");
    }
}
