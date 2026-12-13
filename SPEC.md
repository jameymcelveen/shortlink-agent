# Short-link service with a human-gated agent: spec

Working name: shortlink-agent. Written by Homer for Jamey, Fri 2026-12-11.

## Why this exists
A small, finished C# repo that shows how Jamey builds, for the Blackbaud Principal Software Engineer, Agents for Good tech discussion. Easy to walk through in 15 minutes. Real and small. Never claim anything it does not do.

## Goals
1. Clean .NET API work in Blackbaud's stack: .NET, SQL Server, Cosmos DB, REST, and an Angular front end built with Blackbaud's SKY UX.
2. One small, safe LLM agent: tool use, structured output, a human approval gate, prompt evals.
3. An AI-native process visible in the repo: spec, plan, tasks, scenarios, tests, CI, decision notes, and a README on how Claude Code was used.

## Non-goals
- No user accounts, billing or admin UI.
- No Angular feature work beyond the showcase pages listed below. The app is a window onto the API and the process, not a product.
- No Kubernetes. Docker Compose is enough.
- No multi-agent framework. One agent, one job.

## Stack
- .NET (current LTS), C#, ASP.NET Core minimal APIs, OpenAPI.
- SQL Server in Docker with EF Core for links and approvals.
- Cosmos DB (local emulator) for click events.
- Azure OpenAI for the agent (Jamey's decision, 2026-12-12, to match the role's Azure stack). Deployment name, endpoint and key from configuration, never hard-coded. Official SDK if it fits, otherwise a thin HttpClient wrapper behind an interface.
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
Tabs in the web app. Each starts as a short placeholder that says it is coming, and gets built in its own slice:
Overview, API explorer, Agent trace, Evals, Security demos, Architecture, Dev workflow, Claude Code, Practices and CI.
A full-screen Slides route sits outside the tabs. The plan for every page is in tasks/BACKLOG.md (slices 4 to 9), and the design rules are in docs/showcase/sky-ux-guide.md.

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
- The Angular app is a shell with placeholder pages until those slices are built. Azure deployment is not shown unless added later.
- A demo, not a production system. The evals are small.

## Day plan
- Day 1: slice 1, scenarios, tests, CI, Docker Compose.
- Day 2: slice 2, agent, approval flow.
- Day 3: evals, README, decision notes. Stop. No day 4 features.
