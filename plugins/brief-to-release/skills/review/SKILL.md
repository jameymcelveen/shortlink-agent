---
name: review
description: Review the current diff against SPEC.md, CLAUDE.md and the human gates before a commit.
disable-model-invocation: true
---

Use the `brief-to-release:reviewer` agent on the current uncommitted changes, or on the branch's changes against main when nothing is uncommitted. Report problems in order of severity, and say plainly if anything in the diff goes beyond SPEC.md or the current slice. Do not edit files.
