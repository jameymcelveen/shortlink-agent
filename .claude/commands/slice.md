---
description: Build the next unchecked slice from tasks/BACKLOG.md
---
Read CLAUDE.md, SPEC.md and tasks/BACKLOG.md. Find the first slice with unchecked items.

1. Restate the slice in three lines and list the files you expect to touch. Wait for my yes.
2. Write or update the feature scenarios and failing tests first.
3. Implement until tests pass. Keep changes inside this slice.
4. Run dotnet build, dotnet test and dotnet format --verify-no-changes.
5. Check off finished items in tasks/BACKLOG.md, then show me the diff summary and stop. Do not commit until I say so.
