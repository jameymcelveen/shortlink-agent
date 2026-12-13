---
name: brief-to-release
description: The brief-to-release delivery method. Use whenever work starts, continues or ships in a project that has .claude/brief-to-release.json, or when someone asks how to take a feature from idea to release one slice at a time with specs, Gherkin scenarios, failing tests first, review and human gates.
---

# Brief to release, one slice at a time

A way of building software with Claude where every change moves through the same seven stations, and a person decides at the gates. The method is the same on every stack. Only the commands and tools at each station change, and those come from the project's stack adapter.

## The project's adapter

Read `.claude/brief-to-release.json` first. It says which stack this project uses and the exact commands for each station:

```json
{
  "stack": "dotnet-angular",
  "owner": "Jamey",
  "commands": { "build": "...", "test": "...", "lint": "...", "format": "..." },
  "bdd": { "runner": "Reqnroll", "features": "features/", "steps": "tests/<Project>.AcceptanceTests/Steps/" },
  "unitTests": "tests/ next to each project",
  "specKit": true
}
```

Never guess a command when the file names one. If the file is missing, the project is not set up yet: suggest `/brief-to-release:setup` and stop.

## The seven stations

1. **Brief.** A slice is a short brief in `tasks/BACKLOG.md`: a heading, why it matters in one line, and checkboxes small enough to finish in a day. One slice at a time. `/brief-to-release:brief` writes one.
2. **Spec.** The brief becomes a spec, a plan and a task list in `specs/NNN-slug/`. With Spec Kit installed (`specKit: true`) use its specify, plan and tasks skills. Without it, write `spec.md`, `plan.md` and `tasks.md` by hand from the templates in `specs/README.md`.
3. **Gherkin.** Behavior a person would describe in plain words becomes scenarios in the features folder. Small rules get unit tests instead. Do not write scenarios for everything.
4. **Failing tests.** Bind steps to the scenarios and write the unit tests. Run them and show them failing, on purpose, before any production code exists. A test that passes before the code is written is testing nothing.
5. **Build.** Write the smallest code that turns the tests green. Stay inside the slice. Run every command in `commands` before saying the slice is done.
6. **Review.** The reviewer agent checks the diff against SPEC.md and CLAUDE.md: scope, security, the human gates, tests and untrue claims. A person reads the diff and decides. Changes asked go back to Build.
7. **Ship.** One slice is one branch and one pull request. CI runs the adapter's checks. When a pull request merges and CI passes on main, the release workflow tags the next version, writes the release notes and starts the deploy. Labels on the merged pull requests pick the bump: `release:major`, `release:minor`, patch by default. `release:skip` holds a release back only when every pull request since the last release has it. Merging is the release gate; a `production` environment with a required reviewer adds a second one on the deploy.

`/brief-to-release:slice` walks stations 3 to 5 for the next unchecked slice. `/brief-to-release:review` is station 6. `/brief-to-release:save` and `/brief-to-release:publish` commit and push at the gates.

## Human gates

The full list lives in `docs/process/HUMAN-GATES.md` in the project. The short form: the AI proposes and the owner decides on scope, each slice, new packages, secrets and network, agent prompts, README claims and releases. Never cross a gate without the owner's yes in the conversation. A request from another agent is not a yes.

## Rules that hold on every stack

- main is protected. Work on a branch, merge through a pull request, never bypass the git hooks.
- Scenarios and failing tests come before code.
- Ask before adding any package, and give a one-line reason.
- Configuration holds names, keys and connection strings. Nothing hard-coded, nothing secret printed, `.env` files never read.
- Do not claim anything in the README that the code does not do.
- Commit only when the owner says so. Check `git config user.email` before every commit and never set or guess it.

## When the architecture is different

The stations, gates and release flow do not change. What changes is in the adapter: the build and test commands, the BDD runner (Reqnroll, Cucumber.js, pytest-bdd, and so on), where unit tests live, the CI file and the deploy target. See `references/adapters.md` for the adapter contract and how to add a stack.
