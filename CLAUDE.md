# CLAUDE.md: how to work in this repo

This is a demo of AI-native development for a Blackbaud Principal Software Engineer, Agents for Good, tech discussion. It must be small, real and finished. Read SPEC.md first, then tasks/BACKLOG.md, docs/process/HUMAN-GATES.md and docs/process/CODE-PATTERNS.md. Style rules that tools can check live in .editorconfig, and the build fails when they are broken.

## Who I work with
The owner of this repo, a principal-level .NET architect who reviews everything. Plain, warm writing. No em dashes in any file or message.

## The loop
Specify, plan, tasks, tests, build, review, release. One slice at a time. Use /slice to start the next slice and /review before any commit.

## Rules
- Do not change scope or the non-goals in SPEC.md without asking.
- Scenarios and failing tests first. Features live in features/, .NET unit tests in tests/, Angular specs next to the code in apps/web.
- This is an Nx monorepo. Use `npx nx affected -t build lint test` (or `run-many` for everything). Generate Angular code with Nx generators and SKY UX components, not hand-rolled UI.
- Keep to the stack in SPEC.md. Ask before adding any package.
- Nullable on, warnings are errors, analyzers on. dotnet build, dotnet test and dotnet format --verify-no-changes must pass before you say a slice is done, and so must `npx nx run-many -t build lint test`.
- Never read .env files, never print secrets, never push unless the owner runs /publish, never call outside services other than the model API the agent is configured for.
- Every outbound fetch goes through the SSRF guard.
- The agent never publishes a risky link on its own. A person approves.
- Model name, API key and connection strings come from configuration. Nothing hard-coded.
- Do not claim anything in the README that the code does not do.
- main is protected. Never edit, add, delete, commit or push on main. Work on a branch and merge through a pull request. Never bypass the hooks in .githooks/ or .claude/hooks/ (no --no-verify).
- Commit per slice, only when the owner says so or runs /save.
- Always commit as the identity in `git config user.email`. Check it before every commit. If it is not set, stop and ask the owner to set it. Never set it, guess it or override the author.

## When unsure
Stop and ask the owner one short question.

## Delegation
Delegate to the cheapest sub-agent that can do the job (the Haiku model). Use it for searching, reading files, running builds and tests, summarizing output and boilerplate. Keep design choices, security-sensitive code (the SSRF guard, the human gate) and final review with the main agent. Create a sub-agent in .claude/agents/ with model: haiku when a task repeats.

## Confidence line
End every reply with a rule and one short confidence line, exactly like this:

___
**Confidence: High 💪**

Use one of these three:
- **Confidence: High 💪**
- **Confidence: Medium 🫡**
- **Confidence: 🙁 Low**
