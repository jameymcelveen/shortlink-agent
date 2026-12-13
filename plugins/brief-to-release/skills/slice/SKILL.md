---
name: slice
description: Build the next unchecked slice from tasks/BACKLOG.md, scenarios and failing tests first.
disable-model-invocation: true
---

Build the next slice. Notes from the owner, if any: $ARGUMENTS

1. Read `CLAUDE.md`, `SPEC.md`, `.claude/brief-to-release.json` and `tasks/BACKLOG.md`. Find the first slice with unchecked items. Check you are not on main.
2. Restate the slice in three lines and list the files you expect to touch. Wait for a yes.
3. Write or update the Gherkin scenarios in the `bdd.features` folder, and the unit tests where `unitTests` says.
4. Bind the steps in `bdd.steps`. Run `commands.test` and show the new tests failing. If any new test passes already, fix the test before going on.
5. Implement until the tests pass. Keep every change inside this slice. Ask before adding any package.
6. Run `commands.build`, `commands.test`, `commands.lint` and `commands.format`. All must pass.
7. Check off finished items in `tasks/BACKLOG.md`, show the diff summary and stop. Do not commit until the owner says so.
