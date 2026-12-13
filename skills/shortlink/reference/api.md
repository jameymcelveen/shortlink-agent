# shortlink-agent API reference

The base address is `https://lnk.jamey.co`, or `http://localhost:8080` for a local `docker compose up`. JSON uses camelCase. Errors are RFC 9457 problem details: read `detail` for a plain sentence. The live OpenAPI document is at `/openapi/v1.json`.

## Create a link

`POST /links`

```json
{ "url": "https://example.org/a/long/path", "review": true }
```

`201 Created`:

```json
{
  "code": "BCDFGHJ",
  "shortUrl": "https://lnk.jamey.co/BCDFGHJ",
  "status": "live",
  "creatorToken": "shown once, keep it",
  "expiresAt": "2026-12-20T10:00:00+00:00",
  "review": { "verdict": "allow", "reason": "A product page.", "suggestedAlias": "example", "flags": [] },
  "notice": null
}
```

- `status` is `live`, `pending` or `rejected`. Only `live` redirects.
- `review` is null when `review` was false.
- `notice` is a plain sentence when the link did not go live for a reason other than the agent, such as the daily cap on model calls.
- `creatorToken` is the only key to approve or reject. The API stores its hash, so it cannot be shown again.
- Visitor links expire after 7 days.

## Read a link

| Request | Answer |
| --- | --- |
| `GET /{code}` | `302` to the target when live. A pending, rejected or expired link gets a short page that never names the target. |
| `GET /links/{code}` | `{ code, shortUrl, url, status, createdAt, expiresAt, decidedAt, review }` |
| `GET /links/{code}/stats` | `{ code, clickCount, recentClicks: [timestamps] }` |
| `GET /links/{code}/review` | The agent's run: `{ code, verdict, reason, suggestedAlias, promptVersion, model, latencyMs, inputTokens, outputTokens, flags, steps, reviewedAt }`. Each step is `{ number, kind, title, detail, elapsedMs, inputTokens?, outputTokens? }`. `404` when the link was made without review. |

## Decide on a pending link

`POST /links/{code}/approve` or `POST /links/{code}/reject`, with the header `X-Creator-Token: <creatorToken>`.

| Status | Meaning |
| --- | --- |
| `200` | Done. The body is the link, as in `GET /links/{code}`. |
| `403` | The token is missing or not this link's creator token. |
| `404` | No link has this code. |
| `409` | The link is not pending. |

## Pay per call with x402 (testnet)

`POST /x402/links` takes the same body as `POST /links`.

1. Without a payment the answer is `402` with a `PAYMENT-REQUIRED` header: base64 JSON `{ x402Version: 2, error, resource, accepts: [{ scheme, network, amount, asset, payTo, maxTimeoutSeconds, extra }] }`. `amount` is in the asset's smallest unit (USDC has 6 decimals).
2. Send the request again with a `PAYMENT-SIGNATURE` header: base64 JSON `{ x402Version: 2, resource, accepted, payload: { signature, authorization: { from, to, value, validAfter, validBefore, nonce } } }`.
3. When the link goes live the API settles the payment and adds a `PAYMENT-RESPONSE` header: base64 JSON `{ success, transaction, network, payer }`. A link that does not go live is not charged, and the same payment can be used again.

Testnet only (Base Sepolia, `eip155:84532`) with a simulated facilitator that checks the fields and the single-use nonce, not the signature. No money moves.

## Errors

| Status | Usual cause |
| --- | --- |
| `400` | The body is not JSON with a `url`, or the address is refused: not absolute http or https, too long, or a private, loopback or metadata address (the SSRF guard). |
| `402` | x402 route only: pay, or the payment was refused (the challenge's `error` says why). |
| `429` | Too many requests, or too many agent reviews, from one address. Wait for `Retry-After` seconds. |
