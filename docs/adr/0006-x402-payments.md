# ADR 0006: x402 payments with a simulated facilitator

Date: 2026-12-13
Status: accepted

## Context
Jamey asked for an x402 endpoint: HTTP 402 payments, so an AI agent with a wallet can pay per call without an account. The demo is public, CLAUDE.md allows no outside services other than the model API, and no secrets may live in the repo. Jamey's earlier work in xee.la (spec 003, a Hono gate on the official @x402 packages) and x402-dotnet (a design and scenarios for a .NET gate) gave the shape.

## Decision
- One paid endpoint, `POST /x402/links`, that wraps the normal create. It speaks x402 version 2 over HTTP: `PAYMENT-REQUIRED` on the 402, `PAYMENT-SIGNATURE` from the client, `PAYMENT-RESPONSE` on success, all base64 JSON, with the spec's error codes.
- Verify, run the work, then settle only if the link went live. A failed create, an error, or a link left pending for review releases the payment so it can be used again (xee.la's "settle only on success" rule).
- The facilitator sits behind `IPaymentFacilitator`, as in the x402-dotnet design. The one shipped today is `SimulatedFacilitator`: it checks version, scheme, network, asset, payee, exact amount, the time window and a single-use nonce, but not the EIP-712 signature, and it returns a transaction id that starts with `simulated:`.
- The network is locked to testnets (only Base Sepolia today). Options validation fails start-up on anything else.
- Price, asset and payee are configuration. The default payee is a placeholder address that holds nothing.

## Why
A real facilitator means an outside call, and checking EIP-712 signatures in .NET means a crypto package. Both need Jamey's yes, and neither is needed to show the protocol, the gate and the "never charge for failed work" rule. The interface keeps the swap to a real facilitator small. The cost: the demo proves the flow, not the cryptography, and the README says so.
