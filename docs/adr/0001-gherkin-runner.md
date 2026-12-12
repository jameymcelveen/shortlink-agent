# ADR 0001: Reqnroll as the Gherkin runner

Date: 2026-12-11
Status: accepted

## Context
The scenarios in `features/` need a .NET runner. `SPEC.md` expects Reqnroll but asks us to verify that it
is current first.

## Decision
Use Reqnroll with xUnit v3, through the `Reqnroll.xunit.v3` package. Version 3.3.4 was the latest stable
release listed on NuGet when checked. Jamey approved the package. It is added in slice 1.

## Why
- Reqnroll's compatibility page lists .NET 10 and xUnit v3 as supported.
- NuGet shows no deprecation notice for Reqnroll. It marks SpecFlow, which Reqnroll was rebooted from, as
  legacy and no longer maintained.
- We chose v3 over the xUnit 2.x package because this is a new repo with no v2 tests to carry. We give up
  the larger pool of examples written for v2.

Sources, checked 2026-12-11:
- https://www.nuget.org/packages/Reqnroll.xunit.v3
- https://www.nuget.org/packages/SpecFlow
- https://docs.reqnroll.net/latest/installation/compatibility.html
