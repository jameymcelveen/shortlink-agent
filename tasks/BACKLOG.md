# Backlog

Work one slice at a time. Check a box only when tests pass and the slice is committed.

## Setup (before slice 1)

- [x] git init, first commit of this scaffold
- [x] Spec Kit initialized for Claude Code (follow its README), with SPEC.md as the starting input
- [x] Confirm which Gherkin runner is current for .NET (Reqnroll is the expected choice) before adding it

## Slice 1: core service

- [x] Solution and projects under src/ and tests/
- [x] Short code generator (consonant-only alphabet, blocklist, crypto RNG) with unit tests
- [x] POST /links, GET /{code}, GET /links/{code}/stats
- [x] URL validation and SSRF guard with unit tests
- [x] Rate limiting, health endpoint, problem-details errors, structured logging
- [x] SQL Server (Docker) with EF Core and a unique index on the code
- [x] First EF Core migration (links table and unique index), committed and applied when the API starts
- [x] Cosmos DB emulator for click events
- [x] docker-compose.yml, GitHub Actions workflow (build, test, format check)
- [x] features/links.feature passing

## Monorepo and web shell (before slice 1 merges)

- [x] Nx workspace at the root, .NET projects picked up by @nx/dotnet
- [x] Angular app in apps/web with SKY UX (modern theme) and a tab shell, one route per showcase page
- [x] CI runs `nx affected` for build, lint and test, and the databases only when .NET changed
- [ ] Showcase pages: planned below in slices 4 to 9, in build order

## Slice 2: the agent

- [x] Agent interface and Azure OpenAI implementation (deployment name and endpoint from config, keyless through managed identity; official OpenAI client on the Azure v1 endpoint, see ADR 0003)
- [x] Record every step of a run (prompt version, tool call, tool result, verdict, tokens, latency) so the Agent trace page can replay it (GET /links/{code}/review)
- [x] fetch_page_summary tool behind the SSRF guard (timeout, size cap, every redirect rechecked, connection pinned to the checked address)
- [x] Structured verdict: allow, review, block (JSON schema output, plus guardrails in code: injection tripwire, no allow without reading the page, failures go to a person)
- [x] Pending state, approve and reject endpoints
- [x] Visitor ownership: an anonymous creator token on each link; a visitor can approve or reject only their own links; visitor links expire after 7 days (decided 2026-12-12, see features/sharing.feature)
- [x] Store each decision with prompt version, model, latency
- [x] EF Core migration for link state and agent decisions
- [x] features/agent-review.feature passing (and the sharing.feature scenarios for ownership, expiry, the review limit and the daily cap)

## Slice 3: evals and polish

- [x] Eval runner (separate command, not part of normal tests) and pass-rate report (`make evals`, ADR 0004)
- [ ] Prompt-injection cases pass (two cases written and passing against a scripted model; the first real run is my `make evals`)
- [x] README rewritten, architecture diagram, "How I built this with Claude Code"
- [x] 3 to 5 decision notes in docs/adr (0001 to 0004)
- [ ] Stop the core here. Everything below is the showcase, which I approved on 2026-12-12.

## Showcase plan

Why: the app is a window onto the API and the process, built to show the skills in the Agents for Good role.
Build order: merge PR 1, slice 2 (agent), slice 3 (evals), then slices 4 to 9. Each slice ships one or two
tabs, fully built, before the next starts.
Update 2026-12-13: I want the Angular app built out and Azure deploys started now. Slice 4 (app shell and
Home) and slice 5 (deploy) can run alongside slice 2. Pages that need the agent still wait for slice 2.
Approved designs: the showcase wireframes, the home page sketch and the metro map spike (private design canvases;
the rules they settled are written into this backlog, specs/001-showcase-ui/spec.md and docs/showcase/). Design guidance for every page lives in
[docs/showcase/sky-ux-guide.md](../docs/showcase/sky-ux-guide.md). Scenarios live in
[features/sharing.feature](../features/sharing.feature) and [features/showcase.feature](../features/showcase.feature).
Items marked (ask) add a package or a paid service and need my yes first.

## Slice 4: SKY UX the Blackbaud way

- [ ] Match the SKY UX setup guide: `ng add @skyux/packages`, SKY stylesheets first in the build styles, modern theme, `ng update @skyux/packages` documented in the README
- [ ] SKY UX lint rules: `eslint-config-skyux` on top of angular-eslint, plus its Stylelint rules (ask)
- [ ] SKY UX test matchers: `@skyux-sdk/vitest`, so every page test asserts `toBeAccessible()` (ask)
- [x] Use SKY UX test harnesses in component tests instead of CSS selectors (tabs, vertical tabs, action buttons, status indicators; the URL field is still driven through the DOM)
- [ ] Install Blackbaud's `skyux-sidekick` agent skill (`npx skills add https://github.com/blackbaud/skyux-skills --skill skyux-sidekick`) so Claude Code reads current SKY UX docs before it writes UI code (ask)
- [x] Light and dark color modes with a user toggle (modern theme supports both) (SKY toggle switch in the header; follows the system setting until the visitor chooses)
- [x] Tab structure from the wireframes: Home, Overview, API explorer, Agent trace, Evals, Security demos, Architecture, How it's built. How it's built holds vertical tabs for Dev workflow, Claude Code, and Practices and CI. A "Present slides" button sits in the header
- [x] Home page (the landing route): an infographic grid of cards on the SKY UX fluid grid. The hero card is the live shortener (URL field, Shorten button): it sends the link to the review agent and leads to Overview; three big numbers come from real rules (7 days, 1 person, 0 unguarded fetches). One card per demo page with pre-rendered isometric art from the approved sketch, plus a Presentation banner that opens the slides. No invented stats
- [ ] Icon pipeline: a build step pulls the licensed iso icons from private storage (never the repo), recolors them per card (yellow to the accent, greys to accent tints) and writes PNGs; the repo holds icon ids and the recolor rules only
- [x] Overview tab becomes an action hub: "Needs attention" (pending links to review), common actions (Shorten a link, Run a security demo, Start the tour), and a short "what this is" with inline help (Needs attention stays empty until slice 2; inline help still to do)
- [x] Add a Slides route outside the tab shell (full screen), with a link from Overview (placeholder deck; "Present slides" sits in the header on every tab)
- [ ] Accessibility pass: one h1 per page, keyboard path through every tab, WCAG 2.2 AA as the target, a11y check in CI
- [ ] ADR: why SKY UX, Nx and the modern theme

## Slice 5: deploy it

- [ ] Infrastructure as code in Bicep under infra/: Azure Container Apps (API), Static Web Apps (web), Azure SQL serverless, Cosmos DB free tier, Azure OpenAI deployment, Key Vault, managed identity, Application Insights
- [ ] GitHub Actions deploy with OIDC federated credentials (no stored cloud secrets), on a release tag (v*) on main only, after a human approves the environment (workflow written, not yet run: .github/workflows/deploy.yml; needs the production environment and its federated credential, see docs/deploy/azure-setup.md Step 8)
- [ ] Domains: web at agents-for-good.jamey.co and agents-for-good.jameymcelveen.com; API and short links at lnk.jamey.co
- [ ] Cloudflare (jamey.co): proxied records, TLS full (strict), WAF custom rule that blocks traffic from outside the US on lnk.jamey.co
- [ ] Origin lock: the Container App accepts only Cloudflare traffic (a secret header or Cloudflare IP ranges), so nobody can bypass the US-only rule through the *.azurecontainerapps.io address
- [ ] Vercel DNS (jameymcelveen.com): CNAME for agents-for-good to Static Web Apps. The static UI is not geo-blocked; the API it calls is
- [x] CORS on the API allows only the two web hosts
- [ ] Cost guards for open access: per-IP limits on link creation, a tighter per-IP limit on agent reviews, a daily cap on model calls, and an Azure budget alert at $30 a month (the review limit and the daily model call cap shipped with slice 2; the budget alert is in setup.sh; the caps count per replica, so they need a shared store if the API ever runs more than one)
- [ ] Open Graph: short links unfurl well in SMS and Slack (see features/sharing.feature); link-preview bots are not counted as clicks
- [ ] Open Graph and Twitter card tags, plus a share image, on the showcase site itself
- [x] Health check and a status line on Overview that shows API up or down
- [ ] ADR: hosting, DNS and geo blocking choices and their monthly cost

## Slice 6: API explorer and security demos

- [x] API explorer reads the live OpenAPI document (/openapi/v1.json) and lists every endpoint, grouped by tag
- [x] Each endpoint expands to a SKY UX form built from its schema, a Send button, and the response: status, headers (rate-limit headers shown), body and timing (2026-12-13: pick an endpoint in a list beside a request pane; the browser shows only headers the API exposes through CORS, today Content-Type and Retry-After. GET /{code} opens in a new tab because a cross-site page cannot read a redirect)
- [x] Show the matching curl command for every call, with a copy button
- [x] Empty-state help on first visit: "Start by shortening a link" with one click to prefill an example
- [x] Security demos page, one box per guardrail, each with a Try it button that calls the real API:
  - [x] SSRF guard: try the cloud metadata address and private ranges, see the problem-details refusal
  - [x] Rate limit: send a burst, watch the counter, see 429 and Retry-After
  - [x] Prompt injection: a hosted test page tells the agent to mark it safe; the verdict is not allow (the page is kept in memory on the server and served only to the demo agent, so no outside host is needed)
  - [x] Human gate: a risky link stays pending and does not redirect until a person approves
  - [x] Geo block: explained with the Cloudflare rule shown (it cannot be triggered from inside the US)
- [x] Demo targets are fixed server-side; the security page never lets a visitor point the fetcher at an arbitrary host

## Slice 7: agent trace and evals dashboard

- [ ] Agent trace uses the SKY UX split view pattern: a list of agent runs (pending first), and a workspace that replays one run step by step: input, prompt version, tool call, tool result, verdict, reason, tokens and latency (first version 2026-12-13: a list of this browser's runs beside a replay pane, built from SKY boxes; not yet the SKY split view component, and only runs made in this browser, since visitors never sign in)
- [ ] Live view: a run started from the explorer streams its steps to the trace page as they happen (server-sent events)
- [ ] The review queue is the human gate: Approve and Reject in the summary action bar, then the next pending run opens (Approve and Reject work on the replay pane today, with the creator token held in memory)
- [ ] Evals and monitoring page: key info tiles for eval pass rate, verdict mix, p95 latency, tokens and cost per day, and model calls left today (first version 2026-12-13: SKY key info tiles for the committed run's pass rate, unsafe allows, p95 latency and tokens, plus prompt version, model calls left today and the review limit from GET /agent/status; the cases table marks each case's latest verdict. Verdict mix and cost per day still to do)
- [ ] Charts drawn with SKY UX data visualization colors; plain SVG first, a chart package only if I approve one (ask)
- [ ] Eval history: each eval run is stored with prompt version and model, so the page shows the pass rate over prompt versions
- [ ] Telemetry: OpenTelemetry traces and metrics to Application Insights, using the GenAI semantic conventions for model calls (ask, packages)
- [ ] Inline help that explains, in plain words, what an eval is (done on the Evals page), what a trace is and why both matter for an agent in production

## Slice 8: how it was built

- [x] Inception page (my ask, 2026-12-13), the first vertical tab: the paper trail from an epic the stakeholders signed (Product manager, customer-facing) through refinement notes (Product owner, team-facing) to the brief, then the plan and features handed off to the Dev workflow. Each document shows who, input, output and approved by, and links to the real file. The epic and refinement notes in docs/inception/ are an illustrative engagement, labeled as such. A tour stop, an X-ray entry and an epic slide go with it
- [x] Dev workflow page: the path Brief, Spec Kit, Gherkin scenarios, failing tests, build, review, ship as an animated pipeline with iso icons, after the animation I shared on 2026-12-13 (it replaced the waterfall walkthrough planned on 2026-12-12). Each stop shows a real excerpt from slice 1 with a link to the file, tools light up as their stop works, a review that asks for changes loops back to build, and reduced motion turns autoplay off
- [x] Claude Code page, the same waterfall walkthrough: CLAUDE.md, slash commands (/slice, /review, /save, /publish), hooks (protect main), sub-agents (reviewer on Haiku), skills (Spec Kit, skyux-sidekick), the confidence line and the human gates, each shown from the real file (2026-12-13: eight steps, each with a word-for-word excerpt and a GitHub link; the step list was first styled like the SKY waterfall (ADR 0010) and is now the real @skyux/progress-indicator waterfall, see ADR 0008. skyux-sidekick is not installed yet, so the page does not show it)
- [ ] Practices and CI page: analyzers, warnings as errors, .editorconfig, dotnet format, Nx affected graph, test counts by layer, accessibility checks, ADR list (first version 2026-12-13: the PR and release pipelines as stages with the person steps marked, a box per practice with iso art and the file that enforces it, and the ADR list. Test counts wait for the build-time facts script below; the Nx graph and accessibility checks are still to do)
- [ ] Facts on these pages come from a build-time script that reads the repo (test counts, scenario counts, ADRs, commands), so the numbers are never hand-typed and never stale

## Slice 9: architecture tour and slides

- [ ] Metro map component (approved spike, see docs/showcase/metro-map.md): a JSON-driven Angular standalone component in libs/showcase/metro-map. Grid of raised tiles, lines drawn flat and tilted with CSS 3D, upright icons placed by per-icon anchors, glass labels that never cover icons, sparks with arrival pulses, night and day looks. Pure geometry functions get unit tests first
- [x] Icons on the deployed site: commit PNGs rendered by `npm run icons:render` (never the SVGs). Page art and the slide deck's icons use `npm run icons:render-pages`
- [ ] Export the metro map as a custom element with Angular Elements once a non-Angular surface needs it (ask, package)
- [ ] Architecture tour: built on the metro map component, an animated diagram of one request, from browser through Cloudflare, the API, rate limiter, URL guard, SQL Server, the agent and Azure OpenAI, the tool fetch through the SSRF guard, the human gate and the Cosmos click event
- [ ] Each node opens a flyout with a plain explanation and a link to the code
- [ ] A second view shows communication: who talks to whom, sync or async, and where a person decides
- [ ] Motion follows SKY UX motion rules (eased, one thing at a time, explains change) and stops under prefers-reduced-motion
- [ ] Static infographic export (SVG and PNG) for the README and LinkedIn
- [x] Slides route built with SKY UX: horizontal progress indicator for position, arrow keys and a presenter-notes toggle, print to PDF (2026-12-13: 15 slides on SKY tokens and buttons; position is a row of slide buttons styled like the SKY horizontal indicator rather than the @skyux/progress-indicator package, to avoid a new dependency; ?slide=N in the address; iso icons per slide; the live metro map on the architecture slide)
- [x] Slide content in one typed file: the problem, the stack, how a short link works (create, code, store, share, click, 302, click event, stats), the agent and its gate, evals, security, the process, what I would do next (apps/web/src/app/pages/slides/slides.deck.ts, plus a slide mapping the job description to the repo)
- [ ] Walkthrough video script (I record it)

## Slice 10: x402 agent payments (my ask, 2026-12-13)

- [x] features/x402.feature: challenge, pay, replay refused, underpay refused, expired refused, failed work never charged, unreadable header
- [x] POST /x402/links behind an x402 version 2 gate, testnet only (start-up fails on any other network), price and payee from configuration
- [x] Simulated facilitator behind IPaymentFacilitator: checks every field and the nonce, not the signature, and moves no money
- [x] CORS lets the web app send PAYMENT-SIGNATURE and read PAYMENT-REQUIRED and PAYMENT-RESPONSE
- [x] API explorer decodes the 402 challenge and pays it with a demo wallet in one click
- [ ] Real facilitator on Base Sepolia (for example the public x402.org one) with real EIP-712 signature checks. An outside service and maybe a package, so ask me first
- [ ] Security demos box for x402: replay and underpayment refused, live
- [ ] Bazaar discovery metadata in the challenge, so x402 directories can list the endpoint (xee.la spec 003 story 4)

## Slice 11: an agent skill for the API (my ask, 2026-12-13)

- [x] skills/shortlink: a Claude Agent Skill (SKILL.md, one dependency-free Node script, an API reference and a page on calling the API from your own app in TypeScript and C#)
- [x] The script creates, checks, replays the review, counts clicks, approves and rejects with the creator token, and pays the x402 route with the demo wallet. It refuses to pay on any network but the testnet
- [x] SKILL.md tells the agent to keep the creator token private and never approve until the person says so in the conversation. The creator token stays the hard check
- [x] Node tests with a fake fetch, run by Nx as the shortlink-skill project. No Gherkin scenario: the scenarios run in .NET against the API, and the skill adds no API behavior. The script was run by hand against the real API in Docker (create, redirect, stats, SSRF refusal, review, approve, reject, x402)
- [x] Claude Code page step and a line on the Claude Code slide
- [ ] Run the skill against the deployed API at lnk.jamey.co from Claude Code on my Mac (the cloud sandbox cannot reach jamey.co)

## Slice 12: MCP server (my ask, 2026-12-13)

I wrote "MPC server", then "If MCP is not hard go for it last", so it is an MCP (Model Context Protocol) server.

- [x] src/ShortlinkAgent.Mcp: tools shorten_link, get_link, get_link_stats and get_review for any MCP client (Claude Code, Claude Desktop). No approve or reject tool, so the human gate holds
- [x] Transport and SDK: the official C# SDK (ModelContextProtocol 2.4.1, checked current on NuGet 2026-12-13) as a console tool in the same solution, over stdio
- [x] Every tool call goes through the same guards as the HTTP API, because the tools call the API: SSRF guard, rate limits, daily model cap
- [x] A scenario per tool, plus a prompt-injection case where a page tells the calling model to approve its own link (features/mcp.feature, run over the real MCP protocol in memory)
- [x] Showcase: a step on the Claude Code page and a line on the Claude Code slide
- [ ] The x402 paid shorten as a tool (needs a demo wallet in C#, as the skill has in Node)
- [ ] Streamable HTTP transport hosted on the API, so a remote MCP client can connect without installing anything
- [ ] Run it from Claude Desktop on my Mac against lnk.jamey.co (the cloud sandbox cannot reach jamey.co)

## Slice 13: guided tour (my ask, 2026-12-13)

- [x] Scenarios in features/showcase.feature: first-visit note, stops checked off on visit and kept after a reload, Start over
- [x] A flag button in the header (a ring shows progress) opens a reusable side panel. The panel is ours, not the SKY UX flyout, because the flyout closes on every route change and the tour has to stay open while you move between pages
- [x] The panel holds the SKY UX waterfall progress indicator, one step per stop, each with why it matters for the role, Take me there and Mark as seen. The active step is the first stop not seen yet, and a stop seen out of order says "(seen)"
- [x] Opening a stop's route checks it off, including the slides; the outside stops (Chrome extension, agent skill, MCP server) are checked off when one of their GitHub links is opened. Progress is kept in localStorage
- [x] A dismissible SKY alert under the header points to the tour on a first visit
- [ ] X-ray view of the page's components in the same side panel, once I share my sketch

## Stretch

- [x] Chrome extension (Manifest V3) in apps/chrome-extension: shortens the current tab's URL through lnk.jamey.co and copies it (a risky link waits for Approve in the popup; features/chrome-extension.feature)
- [ ] Personal shortener mode: I sign in for my own links, so public demo links and personal links are separate (decided 2026-12-12)

## Guardrails (add once the solution exists)

- [ ] Claude Code hook: after an edit to a .cs file, run dotnet format on the project so style never drifts
- [ ] Architecture tests (layering rules) so the code patterns are enforced, not just written down
- [ ] Optional analyzers beyond the built-in ones (verify current packages before adding)
- [ ] Optional: a small "repo doctor" check (script, or zx doctor) that verifies CLAUDE.md, .editorconfig, analyzers, CI and no secrets are all in place
- [x] README quickstart: "Clone, run zx doctor, then docker compose up." Check zx help doctor for the exact stack name first, and only claim what it actually checks
