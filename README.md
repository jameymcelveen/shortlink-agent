# shortlink-agent

A small C# short-link service with a human-gated LLM agent. A demo of how I build: spec first, tests as the contract, a human approving anything risky.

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

## Test it

You need the .NET 10 SDK.

```
dotnet test
```

Unit tests and scenarios need nothing else. Four integration tests use the real databases and are skipped when those are not running. To include them, run `docker compose up -d --wait sql cosmos` first.

## Work on it

After cloning, run `git config core.hooksPath .githooks` once to turn on the git hooks that protect main.

See SPEC.md for the plan and CLAUDE.md for how the AI works in this repo.
