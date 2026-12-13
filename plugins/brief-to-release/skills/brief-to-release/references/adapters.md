# Stack adapters

The method is fixed. A stack adapter supplies everything that depends on the architecture. Each adapter lives in `templates/stacks/<name>/` in the plugin and has:

| File | What it holds |
| --- | --- |
| `stack.json` | The commands and BDD settings that setup copies into the project's `.claude/brief-to-release.json` |
| `ci.yml` | A GitHub Actions workflow named `CI` that runs the same commands. The release workflow waits for a workflow with this exact name |
| `NOTES.md` | Stack rules for CLAUDE.md, the packages setup will propose (each needs the owner's yes), and a golden example for CODE-PATTERNS.md |

## stack.json fields

| Field | Meaning |
| --- | --- |
| `stack` | Adapter name, the folder name |
| `description` | One line shown when choosing a stack |
| `commands.build` | Builds everything. Empty string if the stack has no build step |
| `commands.test` | Runs unit and scenario tests. Must exit non-zero on failure |
| `commands.lint` | Static checks |
| `commands.format` | Checks formatting without changing files |
| `bdd.runner` | The Gherkin runner for this stack |
| `bdd.features` | Folder that holds `.feature` files |
| `bdd.steps` | Where step definitions live |
| `unitTests` | Where unit tests live, in words |
| `packages` | Packages setup proposes to add, each with a reason |
| `scaffold` | Toolchain files CI needs that setup creates when missing, such as version pins, manifests and one passing smoke test |

## Adapters that ship with the plugin

- `dotnet-angular`: .NET with xUnit and Reqnroll, Angular in an Nx workspace. This is the stack shortlink-agent uses.
- `node-ts`: TypeScript on Node with Vitest and Cucumber.js.
- `python`: Python with pytest and pytest-bdd, ruff for lint and format.

## A stack that is not listed

Setup can build a `custom` adapter. It reads the repository (package manifests, build files, existing CI), proposes the four commands and a Gherkin runner, and writes them into `.claude/brief-to-release.json` after the owner says yes. To share it with other projects, copy the three files into a new folder under `templates/stacks/` in the plugin.

## What is not in an adapter

Deploying is project-specific. The release workflow starts `.github/workflows/deploy.yml` on the new tag when that file exists, and skips the deploy when it does not. Write the deploy workflow for your hosting (Azure, AWS, Vercel, a container registry) with a `workflow_dispatch` trigger and a `production` environment if the owner wants to approve each deploy.
