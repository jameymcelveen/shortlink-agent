---
name: brief
description: Turn an idea into the next slice brief in tasks/BACKLOG.md, small enough to build and review in one pull request.
argument-hint: "<what the slice should do>"
disable-model-invocation: true
---

Write a slice brief for: $ARGUMENTS

1. Read `.claude/brief-to-release.json`, `SPEC.md` and `tasks/BACKLOG.md`. If the config is missing, suggest `/brief-to-release:setup` and stop.
2. Check the idea against the goals and non-goals in SPEC.md. If it changes scope, say which line it touches and ask before going on. Scope is a human gate.
3. Draft the slice: a heading `## Slice N: <name>`, one line on why it matters, and three to eight checkboxes. Each checkbox is a behavior or a piece of work that a test can prove. If it will not fit in one pull request, split it and say so.
4. Name the Gherkin scenarios the slice needs (titles only) and the feature file they belong in.
5. Show the draft and wait for a yes. If you are on main, propose a branch name (`slice-N-<name>`) and create it first, because main is protected. Then add it to the end of `tasks/BACKLOG.md`.
6. If `specKit` is true, offer to run Spec Kit's specify, plan and tasks for it next. Otherwise offer to write `specs/NNN-slug/` by hand from `specs/README.md`.
