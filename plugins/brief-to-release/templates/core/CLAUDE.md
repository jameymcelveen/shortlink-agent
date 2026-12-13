# CLAUDE.md: how to work in this repo

{{PROJECT}}. {{BRIEF}}

Read SPEC.md first, then tasks/BACKLOG.md, docs/process/HUMAN-GATES.md and docs/process/CODE-PATTERNS.md. The stack's commands are in .claude/brief-to-release.json.

## Who I work with
{{OWNER}} reviews everything and decides at every gate.

## The loop
Brief, spec, Gherkin, failing tests, build, review, ship. One slice at a time. Use /brief-to-release:brief to write a slice, /brief-to-release:slice to build the next one and /brief-to-release:review before any commit.

## Rules
- Do not change scope or the non-goals in SPEC.md without asking.
- Scenarios and failing tests first.
- Keep to the stack in SPEC.md. Ask before adding any package.
- The four commands in .claude/brief-to-release.json must pass before you say a slice is done.
- Never read .env files, never print secrets, never push unless {{OWNER}} runs /brief-to-release:publish.
- Names, keys and connection strings come from configuration. Nothing hard-coded.
- Do not claim anything in the README that the code does not do.
- main is protected. Never edit, commit or push on main. Work on a branch and merge through a pull request. Never bypass the hooks in .githooks/ (no --no-verify).
- Commit per slice, only when {{OWNER}} says so or runs /brief-to-release:save.
- Always commit as the identity in `git config user.email`. If it is not set, stop and ask. Never set it, guess it or override the author.

## Stack: {{STACK}}
<!-- Setup fills this section from the stack adapter's NOTES.md. -->

## When unsure
Stop and ask {{OWNER}} one short question.
