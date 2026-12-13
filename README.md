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
[![deploy target Azure](https://img.shields.io/badge/deploy_target-Azure-0078D4)](docs/deploy/azure-setup.md)
[![tests xUnit v3 + Gherkin](https://img.shields.io/badge/tests-xUnit_v3_+_Gherkin-5E1F87)](features)
[![web tests Vitest](https://img.shields.io/badge/web_tests-Vitest-6E9F18?logo=vitest&logoColor=white)](apps/web)

A small C# short-link service with a human-gated LLM agent, and an Angular web app built with Blackbaud SKY UX, in one Nx monorepo. A demo of how I build: spec first, tests as the contract, a human approving anything risky.

Status: slice 1 of 3. The link service works. The agent, its approval step and its evals are not built yet. This README gets rewritten at the end of the build, and nothing in it may be untrue.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/link-shortener-dark.png">
  <img src="docs/images/link-shortener-light.png" width="880" alt="Isometric illustration of the finished design: a visitor submits a long link through a firewall to the API, which returns a short code, stores links in SQL and clicks in Cosmos DB, and answers visits with a 302 redirect. A robot flags a risky link and a person approves it.">
</picture>

*The finished design in one picture. The robot reviewer and the person who approves its calls are planned for slice 2, and the cloud hosting is still being set up.*

## Run it

You need Docker. This starts the API, SQL Server and the Cosmos DB emulator:

```
docker compose up --build
```

Then, in another terminal:

```
curl -i http://localhost:8080/links -H "Content-Type: application/json" -d '{"url":"https://example.com/page"}'
```

| Endpoint | What it does |
|---|---|
| `POST /links` | Takes `{"url": "..."}` and returns a code and a short URL |
| `GET /{code}` | Redirects to the original address and records a click |
| `GET /links/{code}/stats` | Returns the click count and the 10 newest clicks |
| `GET /health` | Checks both databases |
| `GET /openapi/v1.json` | Describes the API |

The ports listen on your machine only. The SQL password in `docker-compose.yml` is a local throwaway. Set `MSSQL_SA_PASSWORD` to use your own. Data is gone after `docker compose down`.

## Run the web app

You need Node 24 (see `.nvmrc`).

```
npm ci
npx nx serve web
```

Then open http://localhost:4200. It lands on Home, where the hero card shortens a link through the real API and hands you to Overview. To make that work locally, start the API first with `docker compose up -d --wait`; it allows calls from `http://localhost:4200`. Home and Overview are built. How it's built groups the three process pages in vertical tabs. Those pages and the other tabs say what they will show and arrive in later slices. A toggle in the header switches between light and dark.

## Deploy it

Once the one-time setup in Step 8 of [docs/deploy/azure-setup.md](docs/deploy/azure-setup.md) is done, pushing a release tag on `main` (`git tag v0.2.0 && git push origin v0.2.0`) runs `.github/workflows/deploy.yml`. It checks that the tag is on main and CI passed there, waits for a person to approve the `production` environment and then ships the web app to Azure Static Web Apps and the API to Azure Container Apps.

## Test it

You need the .NET 10 SDK.

```
dotnet test
```

Unit tests and scenarios need nothing else. To build, lint and test everything, .NET and Angular, through Nx:

```
npx nx run-many -t build lint test
```

`npx nx affected -t build lint test` runs only what your branch changed. CI runs the same targets, plus the .NET format check and the Docker checks on every pull request. Four integration tests use the real databases and are skipped when those are not running. To include them, run `docker compose up -d --wait sql cosmos` first.

## Work on it

`make` lists the common tasks: `make check` runs what CI runs, `make up` and `make web` run it locally, and `make release VERSION=v0.2.0` tags main to deploy.

After cloning, run `git config core.hooksPath .githooks` once to turn on the git hooks that protect main.

See SPEC.md for the plan and CLAUDE.md for how the AI works in this repo.
