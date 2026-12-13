# Shortlink Agent Constitution

This file restates the standing rules for Spec Kit commands. `SPEC.md`, `CLAUDE.md` and
`docs/process/` are the sources. If they disagree with this file, they win and this file is fixed.

## Core Principles

### I. Small, Real and Finished

Work MUST stay inside `SPEC.md` and its non-goals. One slice is built at a time. The README MUST NOT
claim anything the code does not do. Rationale: this is a demo people will walk through, so every
claim has to hold up.

### II. Tests First

Scenarios and failing tests MUST exist before the code that makes them pass. Behavior a person would
describe in plain words gets a Gherkin scenario in `features/`. Smaller rules get unit tests in
`tests/`.

### III. A Person Decides

The AI proposes and the owner decides. The gates in `docs/process/HUMAN-GATES.md` MUST be honored. In the
product, the agent MUST NOT publish a risky link on its own.

### IV. Safe by Default

Every outbound fetch MUST go through the SSRF guard. Secrets MUST NOT be committed, logged or printed.
Model name, API key and connection strings MUST come from configuration.

### V. Enforced Quality

Nullable is on, analyzers are on and warnings are errors. Code follows `docs/process/CODE-PATTERNS.md`.
A rule that a tool can check SHOULD be enforced by that tool instead of by memory.

## Technology Constraints

The stack is the one listed in `SPEC.md`. A new package MUST have a one-line reason and the owner's yes
before it is added.

## Development Workflow

The order is specify, plan, tasks, tests, build, review, release. Once the solution exists,
`dotnet build`, `dotnet test` and `dotnet format --verify-no-changes` MUST pass before a slice is
called done. Commits are made per slice, and only when the owner says so.

## Governance

Changes to this file need the owner's yes. Versions follow semantic versioning: major for removing or
redefining a principle, minor for adding one, patch for wording. Each slice review checks the diff
against these principles.

**Version**: 1.0.0 | **Ratified**: 2026-12-11 | **Last Amended**: 2026-12-11
