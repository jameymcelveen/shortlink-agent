# Short-link service with a human-gated agent: spec

Working name: shortlink-agent. Written by Homer for me, Fri 2026-12-11.

## Why this exists
A small, finished C# repo that shows how I build, for the Blackbaud Principal Software Engineer, Agents for Good tech discussion. Easy to walk through in 15 minutes. Real and small. Never claim anything it does not do.

## Goals
1. Clean .NET API work in Blackbaud's stack: .NET, SQL Server, Cosmos DB, REST, and an Angular front end built with Blackbaud's SKY UX.
2. One small, safe LLM agent: tool use, structured output, a human approval gate, prompt evals.
3. An AI-native process visible in the repo: spec, plan, tasks, scenarios, tests, CI, decision notes, and a README on how Claude Code was used.

## Non-goals
- No user accounts, billing or admin UI. One exception, decided 2026-12-12: a single owner sign-in for my personal links. Visitors never sign in. A second, decided 2026-12-13: one x402 pay-per-call endpoint, testnet only with a simulated facilitator, to show agent payments. No real money, no accounts.
- No Angular feature work beyond the showcase pages listed below. The app is a window onto the API and the process, not a product.
- No Kubernetes. Docker Compose is enough.
- No multi-agent framework. One agent, one job.

## Stack
- .NET (current LTS), C#, ASP.NET Core minimal APIs, OpenAPI.
- SQL Server in Docker with EF Core for links and approvals.
- Cosmos DB (local emulator) for click events.
- Azure OpenAI for the agent (my decision, 2026-12-12, to match the role's Azure stack). Deployment name and endpoint from configuration, never hard-coded. In Azure the API signs in with its managed identity, so no key exists; a key is accepted only for local runs. Official SDK if it fits, otherwise a thin HttpClient wrapper behind an interface.
- xUnit for unit tests. Gherkin scenarios in features/ with a .NET runner (Reqnroll is the expected choice; verify it is current first).
- Angular with Blackbaud SKY UX (modern theme) for the web app in apps/web.
- Nx monorepo: one workspace holds the .NET projects (through @nx/dotnet) and the Angular app. CI runs only what a change affects.
- GitHub Actions for build, lint, test and format check.

## Process
- Spec Kit drives the flow: specify, plan, tasks. Initialize it for Claude Code following its README, and use this file as the starting input. Its generated files stay in the repo.
- Behavior is written as Gherkin first (features/). Unit tests cover the small stuff. Do not write scenarios for everything.
- Human gates are listed in docs/process/HUMAN-GATES.md.

## Repo layout
- src/ and tests/: the .NET API and its tests, unchanged by the move to Nx. Nx finds them from their .csproj files.
- apps/web: the Angular app. A SKY UX page with one tab per showcase page, each tab its own route.
- nx.json and package.json at the root. `npx nx run-many -t build lint test` runs everything.

## Showcase pages (web app)
Updated 2026-12-13 from the approved wireframes, home page sketch and metro map spike.
- Home (the landing page): an infographic card grid. The hero card is the live link shortener, and it leads to Overview. One card per page, plus a Presentation banner that opens the slides.
- Seven top tabs, each its own route: Home, Overview (shorten a link and the action hub), API explorer, Agent trace, Evals, Security demos, Architecture.
- How it's built is the eighth tab. It holds vertical tabs for Inception, Dev workflow, Claude Code, and Practices and CI. Inception (added 2026-12-13, my ask) is the paper trail before the build: an illustrative epic and refinement notes in docs/inception/, then the brief, plan and features, each with who wrote it and who approved it. Dev workflow is an animated pipeline of iso icons from Brief to Ship, showing a real excerpt of each step's file (see docs/adr/0005-animated-dev-workflow.md). Claude Code is a click-through walkthrough on the SKY UX waterfall progress indicator, and each step opens the real repo file in a modal.
- Architecture is an isometric metro map: services sit on raised tiles in a grid, lines are request paths, and sparks travel the lines. It is one reusable, JSON-driven Angular component (see docs/showcase/metro-map.md), and other pages may reuse it.
- Slides sit outside the tab shell, full screen, opened from a "Present slides" button in the header.
Each page starts as a short placeholder that says it is coming, and gets built in its own slice. The plan for every page is in tasks/BACKLOG.md, the user stories are in specs/001-showcase-ui/spec.md, and the design rules are in docs/showcase/sky-ux-guide.md.

## Link ownership (decided 2026-12-12)
- A visitor can approve or reject only the links they created, tracked with an anonymous creator token. Visitor links expire after 7 days.
- My personal links need my sign-in, never expire on their own, and are kept apart from demo links.

## Artwork license
- The isometric icons are licensed Envato art. Raw SVGs never go in this public repo. The repo stores icon ids only, and the deploy pulls the art from private storage. Finished diagrams may be committed as PNG.

## Hosting (decided 2026-12-12)
- Azure Container Apps for the API, Static Web Apps for the web app, about $10 to $30 a month.
- Web app at agents-for-good.jamey.co and agents-for-good.jameymcelveen.com. API and short links at lnk.jamey.co.
- Open to the public with rate limits and a daily cap on model calls. US traffic only, blocked at Cloudflare.
- Short links unfurl in text messages and Slack through Open Graph tags.

## Features, in order
### Slice 1: core service (day 1)
- POST /links takes { "url": "..." } and returns a short code and short URL.
- GET /{code} redirects (302) and records a click event.
- GET /links/{code}/stats returns click count and recent clicks.
- Short codes: 7 characters, cryptographic RNG, consonant-only alphabet BCDFGHJKLMNPQRSTVWXZ plus a small blocklist, so a code can never spell a word. Unique index in SQL Server, retry on collision.
- Validation: absolute http and https URLs only, length cap, reject private and loopback addresses (SSRF guard), rate limiting per IP.
- Health endpoint, structured logging, problem-details errors.

### Slice 2: the agent (day 2)
- With review=true on creation, the agent runs before the link goes live.
- The agent gets the URL and returns structured JSON: { verdict: allow|review|block, reason, suggested_alias }.
- One tool: fetch_page_summary(url) returns title, host and a short text snippet, through the same SSRF guard with a timeout and size cap.
- Human gate: allow goes live. review and block wait in a pending state until POST /links/{code}/approve or /reject.
- Every decision is stored with prompt version, model name and latency.

### Slice 3: evals and polish (day 3)
- Prompt evals: 8 to 10 labeled cases in evals/cases.json, a separate runner, a printed pass rate. Not part of the normal test run.
- Prompt-injection case: page text tells the agent to mark it safe. It must not obey. Document how.
- README with architecture diagram, run steps and "How I built this with Claude Code": the spec, what the human reviewed, what the AI got wrong and how it was fixed.
- 3 to 5 short decision notes in docs/adr.

### Slice 10: x402 agent payments (added 2026-12-13, my ask)
- POST /x402/links does what POST /links does, paid per call with x402 version 2 (HTTP 402, PAYMENT-REQUIRED, PAYMENT-SIGNATURE, PAYMENT-RESPONSE headers).
- Testnet only: the network must be Base Sepolia (eip155:84532), and the API refuses to start on any other network. Price, asset and payee come from configuration (section X402). No keys or wallet secrets anywhere.
- A simulated facilitator checks every field of the payment (version, scheme, network, asset, payee, exact amount, time window, single-use nonce) but not the EIP-712 signature, and never touches a chain. It sits behind IPaymentFacilitator so a real one can replace it. Calling a real facilitator is an outside service, so it needs my yes first.
- Verify, do the work, then settle only if the link went live. A failed request or a link waiting for review is never charged, and its payment can be used again.
- The API explorer shows the decoded challenge and pays it with a demo wallet in one click.
- Built from my earlier x402 notes in xee.la (spec 003) and x402-dotnet (design and scenarios). See docs/adr/0006-x402-payments.md.

### Slice 12: MCP server (added 2026-12-13, my ask)
- src/ShortlinkAgent.Mcp: an MCP server over stdio on the official C# SDK. It calls the public HTTP API (address from configuration), so the same guards and limits apply to every tool call.
- Tools: shorten_link, get_link, get_link_stats, get_review. No approve or reject tool: a person decides on a pending link, outside the model.
- Scenarios in features/mcp.feature run the real server and the SDK client in memory, including a page that tells the calling model to approve its own link. See docs/adr/0007-mcp-server.md.

## Definition of done
- docker compose up starts the API, SQL Server and the Cosmos emulator. One command in the README.
- Unit tests for code generation, validation and the SSRF guard. Scenarios pass for the main behaviors.
- CI passes on a clean clone.
- No secrets in the repo.
- Analyzers on, nullable on, warnings are errors.
- Nothing in the README is untrue.

## Talking points
- Prompt engineering and evals: the eval file and pass rate.
- Agent orchestration: one tool, structured output, a human gate.
- Security and trust: SSRF guard, injection test, rate limits, no autonomous risky actions.
- AI-native process: spec to release, visible in the repo.
- SQL Server and Cosmos DB: Cosmos is honestly "learned for this project."
- Past lesson applied: safe random codes, and tenant isolation thinking.

## Honest limits to say out loud
- The Angular app is a shell with placeholder pages until those slices are built. Azure deployment is in progress: say only what is live on the day.
- A demo, not a production system. The evals are small.

## Day plan
- Day 1: slice 1, scenarios, tests, CI, Docker Compose.
- Day 2: slice 2, agent, approval flow.
- Day 3: evals, README, decision notes. Stop. No day 4 features.
