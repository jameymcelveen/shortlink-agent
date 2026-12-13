---
name: setup
description: Set up the current repository for brief-to-release. Choose a stack adapter, copy the process files, CI and release workflows, and turn on the git hooks.
argument-hint: "[dotnet-angular | node-ts | python | custom]"
disable-model-invocation: true
---

Set up this repository for the brief-to-release method. Stack asked for, if any: $ARGUMENTS

The plugin's files are in `${CLAUDE_PLUGIN_ROOT}`. Templates are in `${CLAUDE_PLUGIN_ROOT}/templates/core` and the stack adapters in `${CLAUDE_PLUGIN_ROOT}/templates/stacks`.

1. Check the repository. It must be a git repository with a remote on GitHub. If the current branch is main, create `setup-brief-to-release` first. If `.claude/brief-to-release.json` already exists, say so and stop unless the person asked to redo setup.
2. Pick the stack. Use the argument if given. Otherwise read the repository (`*.csproj`, `package.json`, `pyproject.toml`, existing CI) and propose the adapter that fits, or `custom` when none does. List the adapters with the one-line `description` from each `stack.json`. Wait for a yes.
3. Ask for three things in one message: the project name, the owner who approves at the gates, and a one-paragraph brief of what the project is for. Do not ask for anything you can read from the repository.
4. Show the plan: the branch you will work on, every file you will add (including the adapter's `scaffold` files that are missing), every existing file you would change, the `git config core.hooksPath .githooks` change, and the packages from the adapter's `packages` list, each with its reason. Never overwrite an existing file without saying so first. Wait for a yes.
5. Copy `templates/core` (except `.claude/settings.json`, see step 7) into the repository root, keeping paths. Replace `{{PROJECT}}`, `{{OWNER}}`, `{{BRIEF}}` and `{{STACK}}` in every copied file. Fill the stack sections of `CLAUDE.md` and `docs/process/CODE-PATTERNS.md` from the adapter's `NOTES.md`.
6. Create the adapter's `scaffold` files that are missing, with the stack's own tools where it has them (`dotnet new`, `npm init`, `npx nx init`). Include one smoke test that passes, so CI is green from the first pull request.
7. Merge `templates/core/.claude/settings.json` into the project's `.claude/settings.json`, keeping anything already there. It makes Claude Code ask before every `git commit` and `git push`, and denies reading `.env` files.
8. Copy the adapter's `ci.yml` to `.github/workflows/ci.yml`. Keep the workflow name `CI`, because the release workflow waits for it.
9. Write `.claude/brief-to-release.json` from the adapter's `stack.json`, adding `owner` and `specKit` (true only if `.specify/` exists). For `custom`, propose the four commands and the Gherkin runner from what the repository already uses, and write them after a yes.
10. Run `git config core.hooksPath .githooks` and make the hooks executable.
11. Add only the packages the owner said yes to, with the stack's own tool.
12. Run the four commands from the new config. Report what passed and what failed. A fresh project may have no tests yet; say so rather than hide it.
13. Tell the person what is left for them, in this order:
    - Create the labels `release:major`, `release:minor` and `release:skip` on GitHub.
    - Protect main in the GitHub settings: require a pull request and the `CI` check.
    - Merging a pull request is the release gate: once CI passes on main, the release workflow tags and deploys. To approve each deploy as well, create a `production` environment with themselves as a required reviewer and use it in `deploy.yml`.
    - Optional: install Spec Kit (`uvx --from git+https://github.com/github/spec-kit.git specify init --here --ai claude`) for the spec station.
    - Optional: add `.github/workflows/deploy.yml` for their hosting. The release workflow starts it when it exists.
14. Show the diff summary and stop. Do not commit until the owner says so.
