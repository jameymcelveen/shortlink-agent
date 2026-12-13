# shortlink-agent

A small C# short-link service with a human-gated LLM agent, and an Angular web app built with Blackbaud SKY UX, in one Nx monorepo. A demo of how I build: spec first, tests as the contract, a human approving anything risky.

Status: slice 1 of 3. The link service works. The agent, its approval step and its evals are not built yet. This README gets rewritten at the end of the build, and nothing in it may be untrue.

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
