# Implementation Plan: Core Short-Link Service

**Spec**: [spec.md](spec.md) | **Date**: 2026-12-11

## Summary

One ASP.NET Core minimal API project. Links live in SQL Server through EF Core. Click events live in
Cosmos DB. Both sit behind small interfaces, so most tests run without Docker.

## Technical context

- .NET 10 LTS. EF Core and ASP.NET Core packages stay on the 10.0 line to match it.
- Tests: xUnit v3 for unit tests, Reqnroll for `features/links.feature`.
- Delivery: Docker Compose for the API and both databases, GitHub Actions for CI.

## Design choices

- **Codes**: the framework's cryptographic generator picks 7 letters. A blocked code is thrown away. SQL
  Server's unique index decides whether a code is taken, so two requests cannot both win. A collision is
  retried 5 times, then treated as a fault.
- **URL guard**: checks the address as written, with no DNS lookup. IP addresses in any notation are
  parsed before checking. The network list is its own class so the slice 2 fetch tool can reuse it on
  resolved addresses.
- **Clicks are best effort**: if Cosmos DB is slow or down, the redirect still happens and the lost click
  is logged.
- **Unknown JSON fields are refused**: `review` arrives in slice 2. Until then, a caller who sends it gets
  an error instead of an unreviewed live link.
- **Short addresses use a configured base URL**, not the request's Host header, which a caller controls.
- **Startup creates storage**: migrations and the Cosmos container are applied when the API starts. That
  suits a demo. A production system would run them as a separate release step.

## Tests

| Project | Covers | Needs Docker |
|---|---|---|
| `ShortlinkAgent.UnitTests` | Codes, URL guard, link service | No |
| `ShortlinkAgent.Scenarios` | `features/links.feature` over HTTP, with in-memory stores | No |
| `ShortlinkAgent.IntegrationTests` | Unique index, click storage, the whole path on real databases | Yes |

Integration tests are skipped when the databases are not reachable. CI sets `REQUIRE_DATABASES=true`,
which turns a skip into a failure.

## Constitution check

No scope beyond `SPEC.md`. Packages were approved by Jamey on 2026-12-11. Tests come before code. No secrets:
Compose carries a local-only database password and the emulator's published key.
