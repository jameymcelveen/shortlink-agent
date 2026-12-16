# ADR 0003: How the review agent is built

Date: 2026-12-13
Status: accepted (decided while I was away; open to change on my review)
Reviewed and approved: 2026-12-15

## Context
Slice 2 adds one agent that decides whether a new short link goes live. It calls Azure OpenAI, may read the
page through one tool, and must never publish a risky link on its own. I asked for the slice to be built
without me, and said to accept what could be accepted.

## Decision
- **Client.** The official `OpenAI` .NET package (2.15.0) against the Azure OpenAI v1 endpoint
  (`{endpoint}/openai/v1/`), signed in with `Azure.Identity` (1.21.0). This is what Microsoft's current Azure
  OpenAI docs show for .NET. The older `Azure.AI.OpenAI` package's newest stable release is 2.1.0; everything
  newer is beta. Both packages were added under my "auto accept" instruction for this run.
- **Sign-in.** In Azure the API uses its user-assigned managed identity (client id in `AZURE_CLIENT_ID`).
  Elsewhere it uses the Azure CLI login, so evals run on a laptop after `az login`. No key is stored. A key in
  `AzureOpenAI:ApiKey` is accepted for local runs only.
- **Seam.** The agent talks to an `IChatModel` interface. Tests and scenarios use a scripted model, so no test
  calls the network.
- **Loop.** At most three model calls. The fetch tool is offered until it has been used once, and it only
  fetches the link under review. Every answer is held to a strict JSON schema (structured output).
- **Guardrails in code, after the model.** A page that tries to instruct the reviewer cannot be allowed (a
  pattern tripwire). The model cannot allow a page it never read. A model error, an unreadable answer, a
  spent daily cap or a missing configuration all end as `review`, so a person decides.
- **Fetch tool.** Checks the URL with the slice 1 guard, resolves the host itself, refuses if any address is
  private, connects to an address it checked (no second lookup), follows at most three redirects and checks
  each, waits at most five seconds and reads at most 256 KB. No proxy.
- **Human gate.** `review` and `block` both leave the link pending. Only the creator, holding the creator
  token returned once at creation, can approve or reject. Only its SHA-256 hash is stored.
- **Trace.** Every run is stored with its prompt version, model, tokens, latency, flags and each step, and is
  readable at `GET /links/{code}/review`.

## Why
- The human gate is the real defense. The prompt and the tripwire lower how often a person is needed; they do
  not replace the person. This is why failures fail closed.
- The tripwire will miss clever injections and flag some honest pages. Both outcomes only send a link to a
  person, which is the safe direction.
- Following the spec, a visitor can approve their own link even after a `block` verdict. That keeps the demo
  simple, but it means the gate protects people who open a link, not people who create one. If that is not
  wanted, the next step is to make `block` final for visitors.
- The daily cap and the review limit are counted in memory, per replica. The Container App allows two
  replicas, so the real cap can be up to twice the setting. A shared counter would fix that; the Azure budget
  alert and the deployment's token quota are the hard limits.

Sources, checked 2026-12-13:
- https://learn.microsoft.com/azure/foundry/openai/supported-languages
- https://www.nuget.org/packages/OpenAI
- https://www.nuget.org/packages/Azure.AI.OpenAI
