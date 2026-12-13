# Brief to release

A Claude Code plugin that packages the way shortlink-agent is built, so a new project can work the same way from its first commit:

**Brief > Spec > Gherkin > Failing tests > Build > Review > Ship**, one slice at a time, with a person deciding at the gates listed in `docs/process/HUMAN-GATES.md`.

## Install

In Claude Code, in the new project's folder:

```text
/plugin marketplace add jameymcelveen/shortlink-agent
/plugin install brief-to-release@jamey-workflows
/brief-to-release:setup
```

Setup asks which stack the project uses, copies the process files and workflows, and stops before committing anything.

## What you get

| Piece | What it does |
| --- | --- |
| `brief-to-release` skill | Teaches Claude the method: the seven stations, the human gates and the rules that hold on every stack. Loads on its own in a set-up project. |
| `/brief-to-release:setup` | Picks a stack adapter and copies the templates into the repository. |
| `/brief-to-release:brief` | Turns an idea into the next slice in `tasks/BACKLOG.md`, checked against the spec's scope. |
| `/brief-to-release:slice` | Builds the next slice: scenarios and failing tests first, then code until green. |
| `/brief-to-release:review` | Runs the read-only reviewer agent on the diff. |
| `/brief-to-release:save` | One commit for the slice, after the checks pass. |
| `/brief-to-release:publish` | Pushes the branch and opens the pull request. |
| Guard hook | In projects that have `.claude/brief-to-release.json`, refuses file edits and history-changing git commands (commit, push, merge, rebase, reset and others) while on main. It reads shell commands as text, so a redirect such as `echo x > file` still gets through; the git hooks and branch protection are the hard checks. Needs `python3`. |
| Project settings | Setup adds Claude Code permissions that ask before every `git commit` and `git push` and deny reading `.env` files. |
| Templates | `CLAUDE.md`, `SPEC.md`, `tasks/BACKLOG.md`, `HUMAN-GATES.md`, `CODE-PATTERNS.md`, git hooks, a pull request template, the auto-release workflow and branch cleanup. |

The setup, brief, slice, review, save and publish skills run only when a person types them; Claude does not start them on its own. Outside those skills, the project permissions make Claude Code ask before any commit or push, and the reviewer agent can only read files and git history.

## Does it change when the architecture is different?

The method does not. The stations, the gates, one slice per pull request and the release on merge are the same for a .NET API, a Node service or a Python job. What changes is plugged in through a **stack adapter**:

| Changes per stack | .NET and Angular | TypeScript on Node | Python |
| --- | --- | --- | --- |
| Build, test, lint, format | `dotnet`, `nx` | `npm`, `prettier` | `pytest`, `ruff` |
| Gherkin runner | Reqnroll | Cucumber.js | pytest-bdd |
| Unit tests | xUnit | Vitest | pytest |
| CI workflow | Nx affected | npm scripts | pip and pytest |
| Golden code example | C# | TypeScript | Python |

Setup writes the chosen adapter into `.claude/brief-to-release.json`, and every command reads it from there. For a stack that is not listed, setup reads the repository and proposes a `custom` adapter. Deploying is always project-specific: the release workflow starts `.github/workflows/deploy.yml` on the new tag when the project has one, and only tags and releases when it does not. See [skills/brief-to-release/references/adapters.md](skills/brief-to-release/references/adapters.md).

## Releases

Merging a pull request is the release gate. When CI passes on main, the release workflow tags the next version from the merged pull requests' labels and starts the deploy if there is one. `release:skip` holds a release back only when every pull request since the last release has it. For a second gate, give `deploy.yml` a `production` environment with a required reviewer.

## After setup, on GitHub

1. Create the labels `release:major`, `release:minor` and `release:skip`.
2. Protect main: require a pull request and the `CI` check.
3. Optional: add a `production` environment with yourself as a required reviewer.
4. Optional: install [Spec Kit](https://github.com/github/spec-kit) for the spec station. Without it, the plugin writes short spec, plan and task files by hand.

## Tests

`node --test tests/plugin.test.mjs` checks the skills' front matter, that each stack adapter is complete and its CI runs the same four commands, that the core templates and hook wiring are in place, and that the guard hook blocks main only in set-up projects. `claude plugin validate plugins/brief-to-release` checks the manifest.
