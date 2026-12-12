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
- [ ] docker-compose.yml, GitHub Actions workflow (build, test, format check)
- [x] features/links.feature passing

## Monorepo and web shell (before slice 1 merges)

- [x] Nx workspace at the root, .NET projects picked up by @nx/dotnet
- [x] Angular app in apps/web with SKY UX (modern theme) and a tab shell, one route per showcase page
- [x] CI runs `nx affected` for build, lint and test, and the databases only when .NET changed
- [ ] Showcase pages, one slice each: API explorer, agent trace, evals, security demos, architecture, dev workflow, Claude Code, practices and CI

## Slice 2: the agent

- [ ] Agent interface and Anthropic implementation (model name from config)
- [ ] fetch_page_summary tool behind the SSRF guard (timeout, size cap)
- [ ] Structured verdict: allow, review, block
- [ ] Pending state, approve and reject endpoints
- [ ] Store each decision with prompt version, model, latency
- [ ] EF Core migration for link state and agent decisions
- [ ] features/agent-review.feature passing

## Slice 3: evals and polish

- [ ] Eval runner (separate command, not part of normal tests) and pass-rate report
- [ ] Prompt-injection cases pass
- [ ] README rewritten, architecture diagram, "How I built this with Claude Code"
- [ ] 3 to 5 decision notes in docs/adr
- [ ] Stop. No day 4 features.

## Guardrails (add once the solution exists)

- [ ] Claude Code hook: after an edit to a .cs file, run dotnet format on the project so style never drifts
- [ ] Architecture tests (layering rules) so the code patterns are enforced, not just written down
- [ ] Optional analyzers beyond the built-in ones (verify current packages before adding)
- [ ] Optional: a small "repo doctor" check (script, or zx doctor) that verifies CLAUDE.md, .editorconfig, analyzers, CI and no secrets are all in place
- [ ] README quickstart: "Clone, run zx doctor, then docker compose up." Check zx help doctor for the exact stack name first, and only claim what it actually checks
