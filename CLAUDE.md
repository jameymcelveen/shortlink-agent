# CLAUDE.md: how to work in this repo

This is a demo of AI-native development for a Blackbaud Principal Software Engineer, Agents for Good, tech discussion. It must be small, real and finished. Read SPEC.md first, then tasks/BACKLOG.md and docs/process/HUMAN-GATES.md.

## Who I work with
Jamey McElveen, principal-level .NET architect. He reviews everything. Plain, warm writing. No em dashes in any file or message.

## The loop
Specify, plan, tasks, tests, build, review, release. One slice at a time. Use /slice to start the next slice and /review before any commit.

## Rules
- Do not change scope or the non-goals in SPEC.md without asking.
- Scenarios and failing tests first. Features live in features/, unit tests in tests/.
- Keep to the stack in SPEC.md. Ask before adding any package.
- Nullable on, warnings are errors, analyzers on. dotnet build, dotnet test and dotnet format --verify-no-changes must pass before you say a slice is done.
- Never read .env files, never print secrets, never push, never call outside services other than the model API the agent is configured for.
- Every outbound fetch goes through the SSRF guard.
- The agent never publishes a risky link on its own. A person approves.
- Model name, API key and connection strings come from configuration. Nothing hard-coded.
- Do not claim anything in the README that the code does not do.
- Commit per slice, only when Jamey says so.

## When unsure
Stop and ask Jamey one short question.
