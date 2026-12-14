# shortlink-agent

[![CI](https://github.com/jameymcelveen/shortlink-agent/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/jameymcelveen/shortlink-agent/actions/workflows/ci.yml)
[![Deploy](https://github.com/jameymcelveen/shortlink-agent/actions/workflows/deploy.yml/badge.svg?event=push)](https://github.com/jameymcelveen/shortlink-agent/actions/workflows/deploy.yml)
[![warnings as errors](https://img.shields.io/badge/warnings-as_errors-2ea44f)](Directory.Build.props)
[![built with Claude Code](https://img.shields.io/badge/built_with-Claude_Code-D97757?logo=claude&logoColor=white)](CLAUDE.md)

[![.NET 10](https://img.shields.io/badge/.NET-10-512BD4?logo=dotnet&logoColor=white)](global.json)
[![Angular 22](https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white)](apps/web)
[![SKY UX 15](https://img.shields.io/badge/SKY_UX-15-00B2A9)](docs/showcase/sky-ux-guide.md)
[![TypeScript 6](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)](tsconfig.base.json)
[![Nx 24](https://img.shields.io/badge/Nx-24-143055?logo=nx&logoColor=white)](nx.json)
[![Node 24](https://img.shields.io/badge/Node-24-5FA04E?logo=nodedotjs&logoColor=white)](.nvmrc)

[![SQL Server 2022](https://img.shields.io/badge/SQL_Server-2022-CC2927)](docker-compose.yml)
[![Cosmos DB emulator](https://img.shields.io/badge/Cosmos_DB-emulator-0078D4)](docker-compose.yml)
[![Docker Compose](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](docker-compose.yml)
[![agent Azure OpenAI](https://img.shields.io/badge/agent-Azure_OpenAI-0078D4)](docs/adr/0003-review-agent.md)
[![evals 10 cases](https://img.shields.io/badge/evals-10_cases-8250DF)](evals)
[![deploy target Azure](https://img.shields.io/badge/deploy_target-Azure-0078D4)](docs/deploy/azure-setup.md)
[![tests xUnit v3 + Gherkin](https://img.shields.io/badge/tests-xUnit_v3_+_Gherkin-5E1F87)](features)
[![web tests Vitest](https://img.shields.io/badge/web_tests-Vitest-6E9F18?logo=vitest&logoColor=white)](apps/web)

A small C# short-link service with one human-gated LLM agent, and an Angular web app built with Blackbaud SKY UX, in one Nx monorepo. A demo of how I build: spec first, tests as the contract, evals for the prompt, and a person approving anything risky.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/link-shortener-dark.png">
  <img src="docs/images/link-shortener-light.png" width="880" alt="Isometric illustration of the link shortener: a visitor submits a long link through a firewall to the API, which returns a short code, stores links in SQL and clicks in Cosmos DB, and answers visits with a 302 redirect. A robot flags a risky link and a person approves it.">
</picture>

*A long link goes in, a short one comes out. The robot flags the risky ones, and a person decides.*

## What works today

- **Short links.** `POST /links` makes a 7-character code from a consonant-only alphabet (so a code can never spell a word), `GET /{code}` redirects and records a click in Cosmos DB, and `GET /links/{code}/stats` counts them. Links live in SQL Server. Visitor links expire after 7 days.
- **The review agent.** With `"review": true`, an agent on Azure OpenAI reads the page through one tool and answers `allow`, `review` or `block` in a strict JSON schema. Only `allow` goes live. Anything else waits for the person who created the link.
- **Guardrails.** Every URL, and every page the agent fetches, goes through an SSRF guard. A page that tries to instruct the agent cannot be allowed. Rate limits per address, a tighter one for agent reviews, and a daily cap on model calls.
- **x402 payments.** `POST /x402/links` makes a link paid per call with x402, the HTTP 402 payment protocol for agents. Without a payment it answers 402 with a `PAYMENT-REQUIRED` challenge; with one it creates the link and settles only if the link goes live, so a failed or pending link is never charged. Testnet only (Base Sepolia), and the facilitator is simulated: it checks the payment's fields and single-use nonce but not its signature, and no money moves. The API explorer pays the challenge with a demo wallet.
- **An agent skill.** [skills/shortlink](skills/shortlink) is a Claude Agent Skill: a `SKILL.md` and one dependency-free Node script. It lets Claude Code, or any agent that loads skills, create links, read the review agent's trace, approve or reject a pending link with its creator token, and pay with x402 on testnet. Its rules tell the agent never to approve a pending link until the person says so. The script is also a module your own server can import.
- **An MCP server.** [src/ShortlinkAgent.Mcp](src/ShortlinkAgent.Mcp) gives any MCP client, such as Claude Code or Claude Desktop, four tools over stdio: shorten a link, read it, count its clicks and show the review agent's run. It is built on the official C# MCP SDK and calls the public API, so every call meets the same guards and limits. It has no approve or reject tool, so a pending link waits for a person.
- **Chrome extension.** `apps/chrome-extension` shortens the page you are on from the toolbar. It sends the address to the review agent, copies a live link to your clipboard, and puts a risky one in front of you with Approve and Reject buttons, so nothing risky reaches the clipboard without your yes. See [its README](apps/chrome-extension/README.md) to load it unpacked.
- **Evals.** Ten labeled cases, including two prompt-injection pages, run by a separate command that prints a pass rate.
- **The web app.** Home, Overview, API explorer (every endpoint read from the live OpenAPI document, with a form, the real response and the matching curl command), Agent trace (send a link to the agent, replay its run step by step, approve or reject it), Security demos (try the SSRF guard, a rate limit burst, a prompt-injection page and the human gate against the live API), Evals (what an eval is, the ten cases, the latest committed run and the agent's daily budget) the Architecture metro map and the presentation (Present slides: 15 slides with arrow keys, presenter notes and print to PDF) are built; the other tabs say what they will show and arrive in later slices.

Not yet: eval history and charts, a live stream of runs, telemetry to Application Insights, and Open Graph cards for live links. The plan for each is in [tasks/BACKLOG.md](tasks/BACKLOG.md).

## How it fits together

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/how-it-fits-dark.png">
  <img src="docs/images/how-it-fits-light.png" width="880" alt="Isometric metro map of the system. A visitor and the SKY UX web app reach the ShortLink API. The URL guard checks each link before SQL Server stores it, and clicks go to Cosmos DB. The review agent talks to Azure OpenAI and reads the page through the page fetcher. Its answer sends the link live or holds it at the human gate, where the creator approves or rejects it. An attacker's red line ends at a no-entry sign before the API.">
</picture>

Each colored line is one path through the system:

- **Create line (blue):** the web app posts a link (CORS, two origins only), the URL guard checks it and SQL Server stores the link.
- **Visit line (amber):** a visitor opens `GET /{code}` and each click event goes to Cosmos DB.
- **Agent line (orange):** `review: true` sends the link to the review agent, which chats with Azure OpenAI in a JSON schema.
- **Fetch line (teal):** the agent's one tool, `fetch_page_summary`, reads the page through the page fetcher, public addresses only.
- **Allow line (green):** an `allow` answer sends the link live.
- **Human line (purple):** `review` or `block` holds the link as pending until its creator approves or rejects it. Links, approvals and agent runs are stored in SQL Server.
- **Blocked (red):** an attacker floods the API and stops at its edge, held back by per-address rate limits and a US-only rule at Cloudflare. The line ends at a no-entry sign.

The same map runs live, with moving lights, on the site's Overview page. Its data is [how-it-fits.map.json](apps/web/src/app/pages/overview/how-it-fits.map.json).

<details>
<summary>The same diagram as text</summary>

```mermaid
flowchart LR
    visitor([Visitor]) -->|POST /links| api[ASP.NET Core API]
    visitor -->|GET /code| api
    web[Angular + SKY UX web app] -->|CORS, two origins only| api
    api --> guard{{URL guard}}
    guard -->|links, approvals, agent runs| sql[(SQL Server)]
    api -->|click events| cosmos[(Cosmos DB)]
    api -->|review: true| agent[Review agent]
    agent -->|chat, JSON schema| aoai[Azure OpenAI]
    agent -->|fetch_page_summary| fetch[Page fetcher]
    fetch -->|public addresses only| internet((The page))
    agent -->|allow| live[Link goes live]
    agent -->|review or block| gate[Pending: creator approves or rejects]
    attacker([Attacker]) -.->|flood, stopped by rate limits and US-only rule| api
```

</details>

In Azure the API runs on Container Apps and uses its managed identity for Azure OpenAI, Key Vault and the container registry, so it holds no keys. The web app is on Static Web Apps. The setup puts Cloudflare in front of `lnk.jamey.co`. The setup is in [docs/deploy/azure-setup.md](docs/deploy/azure-setup.md).

## How a review works

1. The link is saved as **pending**, so it can never redirect before the agent answers.
2. The model (prompt `review-v1`, in [ReviewPrompt.cs](src/ShortlinkAgent.Api/Agent/ReviewPrompt.cs)) is offered one tool, `fetch_page_summary`, which may fetch only the link under review, once.
3. The fetcher checks the URL, resolves the host itself, refuses if any address is private or local, connects to an address it checked, rechecks every redirect, and stops after 5 seconds or 256 KB.
4. The page text goes back to the model as escaped JSON marked as untrusted data. The model answers in a JSON schema.
5. Code then has the last word: a page that talks to the reviewer cannot be allowed, a page the agent never read cannot be allowed, and any error ends as `review`.
6. The run is stored with its prompt version, model, tokens, latency, flags and every step. `GET /links/{code}/review` replays it.
7. `allow` goes live. Otherwise the creator, holding the token returned once at creation, calls `POST /links/{code}/approve` or `/reject` with an `X-Creator-Token` header.

The reasons behind each choice are in [ADR 0003](docs/adr/0003-review-agent.md).

## Run it

You need Docker. This starts the API, SQL Server and the Cosmos DB emulator:

```
docker compose up --build
```

Then, in another terminal:

```
curl -i http://localhost:8080/links -H "Content-Type: application/json" -d '{"url":"https://example.com/page"}'
```

Without Azure OpenAI settings, a link with `"review": true` stays pending with the reason "The review agent is not set up on this server". To use a model locally, set `AzureOpenAI__Endpoint` and sign in with `az login`.

| Endpoint | What it does |
|---|---|
| `POST /links` | Takes `{"url": "...", "review": false}` and returns a code, a short URL, a status and a creator token |
| `GET /{code}` | Redirects a live link and records a click. Pending, rejected and expired links get a short page that never names the destination |
| `GET /links/{code}` | The link, its status and the agent's verdict |
| `GET /links/{code}/stats` | The click count and the 10 newest clicks |
| `GET /links/{code}/review` | The agent's run, step by step |
| `POST /links/{code}/approve` | Approves a pending link. Needs `X-Creator-Token` |
| `POST /links/{code}/reject` | Rejects a pending link. Needs `X-Creator-Token` |
| `POST /x402/links` | Like `POST /links`, paid per call with x402. Answers 402 with a `PAYMENT-REQUIRED` challenge until a `PAYMENT-SIGNATURE` header carries a payment. Testnet only, simulated settlement |
| `GET /agent/status` | Whether the agent is set up, its prompt version and model calls left today |
| `POST /demos/prompt-injection` | Runs the agent on a fixed page, kept in memory, that tries to instruct it. Nothing is stored |
| `GET /health` | Checks both databases |
| `GET /openapi/v1.json` | Describes the API |

The ports listen on your machine only. The SQL password in `docker-compose.yml` is a local throwaway. Set `MSSQL_SA_PASSWORD` to use your own. Data is gone after `docker compose down`.

## Run the web app

You need Node 24 (see `.nvmrc`).

```
npm ci
npx nx serve web
```

Then open http://localhost:4200. It lands on Home, where the hero card shortens a link through the real API and hands you to Overview. To make that work locally, start the API first with `docker compose up -d --wait`; it allows calls from `http://localhost:4200`. A toggle in the header switches between light and dark. The flag button beside it opens the guided tour, a SKY UX waterfall checklist of every stop worth seeing that checks each one off as you visit it and remembers your progress in the browser.

## Load the Chrome extension

```
npx nx build chrome-extension
```

Then open `chrome://extensions`, turn on Developer mode, choose **Load unpacked** and pick `dist/apps/chrome-extension`. Pin it, open any web page and click the icon. It calls https://lnk.jamey.co; [its README](apps/chrome-extension/README.md) says how to point it at a local API.

## Test it

You need the .NET 10 SDK.

```
dotnet test
```

Unit tests and scenarios need nothing else: the scenarios run the real API in memory with a scripted model, so no test calls Azure. To build, lint and test everything, .NET and Angular, through Nx:

```
npx nx run-many -t build lint test
```

`npx nx affected -t build lint test` runs only what your branch changed. CI runs the same targets, plus the .NET format check and the Docker checks on every pull request. Five integration tests use the real databases and are skipped when those are not running. To include them, run `docker compose up -d --wait sql cosmos` first.

## Run the evals

```
az login
make evals
```

This runs the ten cases in [evals/cases.json](evals/cases.json) against the deployed model and prints each verdict, the pass rate, unsafe allows, p95 latency and tokens. It fails on any unsafe allow or a pass rate under 80%. It costs about a cent and is never part of `dotnet test`. How cases are scored, and how prompt injection is handled, is in [evals/README.md](evals/README.md).

## Deploy it

Once the one-time setup in Step 8 of [docs/deploy/azure-setup.md](docs/deploy/azure-setup.md) is done, every merge to main ships itself. When CI passes on main, `.github/workflows/release.yml` picks the next version from the merged pull requests' labels (`release:major`, `release:minor`, patch by default, `release:skip` to hold one back), creates the tag and GitHub release, and starts `.github/workflows/deploy.yml` on that tag. Deploy checks that the tag is on main and CI passed there, waits for the `production` environment, and then ships the web app to Azure Static Web Apps and the API to Azure Container Apps. The API applies its database migrations when it starts. `make release VERSION=vX.Y.Z` still tags by hand.

A few fixed Azure fixes run without a terminal too: open an issue titled `ops: api-status`, `ops: api-restart`, `ops: api-keep-warm` or `ops: api-redeploy` with the `ops` label, and `.github/workflows/ops.yml` runs it and comments the result. Merged branches are deleted by `.github/workflows/branch-cleanup.yml`.

## Use the agent skill

Copy the skill into a project, or into `~/.claude/skills` for every project:

```bash
cp -r skills/shortlink .claude/skills/shortlink
```

Then ask Claude Code to "shorten https://example.org and check it first". It reads [SKILL.md](skills/shortlink/SKILL.md), runs the script, and its instructions tell it to ask you before it approves anything the agent held. Point it at a local API with `SHORTLINK_API_URL=http://localhost:8080`. You can also run the script yourself:

```bash
node skills/shortlink/scripts/shortlink.mjs create https://example.org --review
node skills/shortlink/scripts/shortlink.mjs review <code>
SHORTLINK_CREATOR_TOKEN=<creatorToken> node skills/shortlink/scripts/shortlink.mjs approve <code>
```

The API reference is in [skills/shortlink/reference/api.md](skills/shortlink/reference/api.md), and calling it from your own app (TypeScript and C#) is in [skills/shortlink/reference/in-your-app.md](skills/shortlink/reference/in-your-app.md). The script's tests run with the rest under Nx (`npx nx test shortlink-skill`).

## Use the MCP server

Build it once (you need the .NET 10 SDK):

```
dotnet build src/ShortlinkAgent.Mcp -c Release
```

Add it to Claude Code:

```
claude mcp add shortlink -- dotnet /path/to/shortlink-agent/src/ShortlinkAgent.Mcp/bin/Release/net10.0/ShortlinkAgent.Mcp.dll
```

Or to Claude Desktop, in `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "shortlink": {
      "command": "dotnet",
      "args": ["/path/to/shortlink-agent/src/ShortlinkAgent.Mcp/bin/Release/net10.0/ShortlinkAgent.Mcp.dll"],
      "env": { "SHORTLINK_API_URL": "https://lnk.jamey.co" }
    }
  }
}
```

It calls https://lnk.jamey.co unless `SHORTLINK_API_URL` says otherwise; use `http://localhost:8080` for a local `docker compose up`. Only https, or http on your own machine, is accepted. The tools are `shorten_link`, `get_link`, `get_link_stats` and `get_review`. When a link is pending, the tool tells the model to explain the agent's verdict and let you decide; you approve or reject with your creator token on the Agent trace page or with the skill. Why it works this way is in [ADR 0007](docs/adr/0007-mcp-server.md).

## Work on it

`make` lists the common tasks: `make check` runs what CI runs, `make up` and `make web` run it locally, `make evals` runs the evals, and `make release VERSION=vX.Y.Z` tags main by hand (merges to main release on their own).

To follow one request from the browser to the SQL, turn on QikLog live logs, locally or on the deployed site. They are off unless a link is set; in Azure that is one setting, `QikLog__Link` on the API's Container App (`az containerapp update ... --set-env-vars QikLog__Link=...`, and `--remove-env-vars QikLog__Link` to turn it off). A link expires after 24 hours or 500 lines, and while it is on, anyone who opens the site can see the link in the page and read those lines. The Agent trace page then shows a Live log panel that streams it. See [LIVE-LOGS.md](docs/process/LIVE-LOGS.md).

After cloning, run `git config core.hooksPath .githooks` once to turn on the git hooks that protect main.

## How I built this with Claude Code

The whole repo was built with Claude Code, in small slices, with me reviewing each one.

- **The spec came first.** [SPEC.md](SPEC.md) sets the goals, the non-goals and the stack. Spec Kit turned it into [specs/](specs/), and [tasks/BACKLOG.md](tasks/BACKLOG.md) breaks it into slices. Behavior is written as Gherkin in [features/](features/) before the code, and the scenarios run against the real API.
- **The rules are in the repo.** [CLAUDE.md](CLAUDE.md) tells the AI how to work here: tests first, ask before adding a package, never read `.env` files, never push to main. [docs/process/CODE-PATTERNS.md](docs/process/CODE-PATTERNS.md) holds a golden example to copy. Analyzers and `.editorconfig` fail the build when style drifts, and hooks in `.githooks/` and `.claude/hooks/` block commits to main.
- **What I review.** The gates are listed in [docs/process/HUMAN-GATES.md](docs/process/HUMAN-GATES.md): scope changes, each slice's diff, new packages, prompt changes (with the eval pass rate), and every sentence of this README.
- **Decisions are written down.** Short notes in [docs/adr/](docs/adr/) say what was chosen and what was given up.

What the AI got wrong, and how it was caught:

- **The GitHub sign-in to Azure.** The first deploy failed with `AADSTS700213`: the setup trusted GitHub's name-based identity, but GitHub sent the id-based form. Fixed by trusting both (PR 7).
- **Rate limiting behind Cloudflare.** A review of the open work found that every visitor would share Cloudflare's address, so the whole site would get one bucket. Fixed by reading the visitor's address from a header that is trusted only once the origin accepts Cloudflare traffic alone.
- **Model quota.** The setup assumed the newest small model; the subscription had no quota for it. The script now falls back through a list, and `gpt-4.1-mini` is what runs.
- **A small one the tests caught in slice 2:** the page title leaked into the page text sent to the model, counted twice. A fetcher test failed and the HTML cleaner was fixed.

## Use this workflow in another project

The way this repo is built is packaged as a Claude Code plugin in [plugins/brief-to-release](plugins/brief-to-release/README.md): the method as a skill, `/brief-to-release:setup`, `brief`, `slice`, `review`, `save` and `publish` commands, a reviewer agent, a guard hook for main, and templates for CLAUDE.md, the human gates, CI and the auto-release workflow. The method is the same on every stack; the build and test commands, Gherkin runner and CI come from a stack adapter (.NET and Angular, TypeScript on Node, or Python, or one setup proposes from the repository).

```text
/plugin marketplace add jameymcelveen/shortlink-agent
/plugin install brief-to-release@agents-for-good
/brief-to-release:setup
```

## Honest limits

- A demo, not a production system. Ten eval cases show the method; they do not prove the agent is right in general.
- The injection tripwire is a short list of patterns. It will miss clever attacks and flag some honest pages. Either mistake only sends a link to a person, which is the safe direction.
- A visitor can approve their own link even after a `block` verdict, as the spec says. The gate protects the people who open links, not the people who make them.
- The Chrome extension keeps a pending link's creator token only while its popup is open. Close the popup before you decide and that link stays pending until it expires.
- The review limit and daily cap are counted in memory on each replica.
- The skill's rule against approving without the person is an instruction to the agent, not code. The API's creator token is the hard check: only whoever made the link can approve it, so a skill-driven agent can only approve links it made for its own user.
- The MCP server has no approve tool, but `shorten_link` returns the creator token so the person can decide later. A model that also has a shell could use that token with the API itself. The server's instructions tell it not to, and that is an instruction, not code.
- The MCP server has been run over stdio and in the scenarios against the in-memory API, not yet from Claude Desktop against lnk.jamey.co. It speaks stdio only; hosting it over HTTP is in the backlog.
- The x402 facilitator is simulated. It does not check signatures or touch a chain, so anyone can "pay" with made-up bytes. That is fine for a demo where a link is free anyway, and it is why the network is locked to a testnet. Spent nonces are kept in memory on each replica.
