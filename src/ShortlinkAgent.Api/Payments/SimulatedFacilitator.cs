using System.Collections.Concurrent;
using System.Globalization;

namespace ShortlinkAgent.Payments;

/// <summary>
/// A stand-in facilitator for the public demo. It checks every field of an exact-scheme payment against the
/// requirements: version, scheme, network, asset, payee, amount, time window and single-use nonce. It does not
/// recover the signer from the EIP-712 signature (it checks only its shape) and it never touches a chain, so no
/// money moves and the transaction it returns is marked simulated. A real facilitator would replace it behind
/// <see cref="IPaymentFacilitator"/>.
/// </summary>
public sealed partial class SimulatedFacilitator : IPaymentFacilitator
{
    /// <summary>Allowed clock difference between the wallet and this server.</summary>
    private static readonly TimeSpan _clockSkew = TimeSpan.FromSeconds(30);

    private readonly ConcurrentDictionary<string, NonceHold> _nonces = new(StringComparer.OrdinalIgnoreCase);
    private readonly Lock _sweepLock = new();
    private readonly TimeProvider _clock;
    private DateTimeOffset _nextSweep = DateTimeOffset.MinValue;
    private readonly ILogger<SimulatedFacilitator> _logger;

    public SimulatedFacilitator(TimeProvider clock, ILogger<SimulatedFacilitator> logger)
    {
        _clock = clock;
        _logger = logger;
    }

    public string Name => "simulated (no chain, no funds move)";

    public Task<VerifyResult> VerifyAsync(PaymentPayload payment, PaymentRequirements requirements, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(payment);
        ArgumentNullException.ThrowIfNull(requirements);
        var result = Check(payment, requirements);
        if (result.IsValid)
        {
            Forget(_clock.GetUtcNow());
            var validBefore = DateTimeOffset.FromUnixTimeSeconds(long.Parse(payment.Payload.Authorization.ValidBefore, CultureInfo.InvariantCulture));
            if (!_nonces.TryAdd(payment.Payload.Authorization.Nonce, new NonceHold(validBefore, Spent: false)))
            {
                result = VerifyResult.Invalid(PaymentErrors.NonceUsed, result.Payer);
            }
        }

        LogVerified(_logger, result.Payer, result.IsValid, result.InvalidReason);
        return Task.FromResult(result);
    }

    public Task<SettlementResponse> SettleAsync(PaymentPayload payment, PaymentRequirements requirements, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(payment);
        ArgumentNullException.ThrowIfNull(requirements);
        var authorization = payment.Payload.Authorization;
        var held = _nonces.TryGetValue(authorization.Nonce, out var hold)
            && !hold.Spent
            && _nonces.TryUpdate(authorization.Nonce, hold with { Spent = true }, hold);
        var response = held
            ? new SettlementResponse(true, null, $"simulated:{authorization.Nonce}", requirements.Network, authorization.From)
            : new SettlementResponse(false, PaymentErrors.NonceUsed, string.Empty, requirements.Network, authorization.From);
        LogSettled(_logger, authorization.From, response.Success);
        return Task.FromResult(response);
    }

    public Task ReleaseAsync(PaymentPayload payment, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(payment);
        var nonce = payment.Payload.Authorization.Nonce;
        if (_nonces.TryGetValue(nonce, out var hold) && !hold.Spent)
        {
            _nonces.TryRemove(new KeyValuePair<string, NonceHold>(nonce, hold));
        }

        return Task.CompletedTask;
    }

    private VerifyResult Check(PaymentPayload payment, PaymentRequirements requirements)
    {
        var accepted = payment.Accepted;
        var authorization = payment.Payload.Authorization;
        var payer = EvmFormats.IsAddress(authorization.From) ? authorization.From : string.Empty;
        string? reason = null;
        if (payment.X402Version != 2)
        {
            reason = PaymentErrors.InvalidVersion;
        }
        else if (accepted.Scheme != requirements.Scheme)
        {
            reason = PaymentErrors.InvalidScheme;
        }
        else if (accepted.Network != requirements.Network)
        {
            reason = PaymentErrors.InvalidNetwork;
        }
        else if (!SameAddress(accepted.Asset, requirements.Asset) || !SameAddress(accepted.PayTo, requirements.PayTo))
        {
            reason = PaymentErrors.InvalidRequirements;
        }
        else if (payer.Length == 0 || !EvmFormats.IsNonce(authorization.Nonce))
        {
            reason = PaymentErrors.InvalidPayload;
        }
        else if (!SameAddress(authorization.To, requirements.PayTo))
        {
            reason = PaymentErrors.RecipientMismatch;
        }
        else if (authorization.Value != requirements.Amount)
        {
            reason = PaymentErrors.ValueMismatch;
        }
        else
        {
            reason = CheckWindow(authorization, requirements);
        }

        if (reason is null && !EvmFormats.IsSignature(payment.Payload.Signature))
        {
            reason = PaymentErrors.InvalidSignature;
        }

        return reason is null ? VerifyResult.Valid(payer) : VerifyResult.Invalid(reason, payer);
    }

    private string? CheckWindow(EvmAuthorization authorization, PaymentRequirements requirements)
    {
        if (!long.TryParse(authorization.ValidAfter, NumberStyles.None, CultureInfo.InvariantCulture, out var after)
            || !long.TryParse(authorization.ValidBefore, NumberStyles.None, CultureInfo.InvariantCulture, out var before)
            || before > DateTimeOffset.MaxValue.ToUnixTimeSeconds())
        {
            return PaymentErrors.InvalidPayload;
        }

        if (after >= before)
        {
            return PaymentErrors.InvalidPayload;
        }

        var now = _clock.GetUtcNow();
        if (DateTimeOffset.FromUnixTimeSeconds(after) > now + _clockSkew)
        {
            return PaymentErrors.NotYetValid;
        }

        var validBefore = DateTimeOffset.FromUnixTimeSeconds(before);
        if (validBefore <= now)
        {
            return PaymentErrors.Expired;
        }

        // A payment must not stay spendable longer than the challenge allowed.
        return validBefore > now + TimeSpan.FromSeconds(requirements.MaxTimeoutSeconds) + _clockSkew
            ? PaymentErrors.InvalidPayload
            : null;
    }

    /// <summary>
    /// A spent nonce whose window has closed can never be valid again, so it no longer needs remembering. Held
    /// nonces stay until the request that holds them settles or releases them. Sweeps at most once a minute.
    /// </summary>
    private void Forget(DateTimeOffset now)
    {
        lock (_sweepLock)
        {
            if (now < _nextSweep)
            {
                return;
            }

            _nextSweep = now + TimeSpan.FromMinutes(1);
        }

        foreach (var (nonce, hold) in _nonces)
        {
            if (hold.Spent && hold.ValidBefore <= now)
            {
                _nonces.TryRemove(new KeyValuePair<string, NonceHold>(nonce, hold));
            }
        }
    }

    private static bool SameAddress(string? left, string? right) =>
        EvmFormats.IsAddress(left) && string.Equals(left, right, StringComparison.OrdinalIgnoreCase);

    [LoggerMessage(LogLevel.Information, "Verified x402 payment from {Payer}: valid {IsValid}, reason {Reason}")]
    private static partial void LogVerified(ILogger logger, string payer, bool isValid, string? reason);

    [LoggerMessage(LogLevel.Information, "Settled x402 payment from {Payer}: success {Success}")]
    private static partial void LogSettled(ILogger logger, string payer, bool success);

    private sealed record NonceHold(DateTimeOffset ValidBefore, bool Spent);
}
