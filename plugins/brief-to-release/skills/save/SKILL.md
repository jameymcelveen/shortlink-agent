---
name: save
description: Commit the current slice as one local commit after checks pass. Running it is the owner's yes to commit.
argument-hint: "[notes for the commit message]"
disable-model-invocation: true
---

Save the current work as one local commit. Running this is the owner's yes to commit. Notes, if any: $ARGUMENTS

1. Run `git config user.email`. If it is empty, stop and ask the owner to set it. Never set it, guess it or override the author.
2. Check the branch. If it is main, stop, suggest a branch name that fits the changes, and wait for a yes before creating it.
3. Read git status and the full diff, including untracked files. If there is nothing to save, say so and stop.
4. Never add `.env` files, secrets, build output or files that look unrelated. Name anything you leave out. If you find a secret, stop.
5. If code changed, run the four commands in `.claude/brief-to-release.json`. If one fails, show the failure and stop.
6. Add the files by name, not with `git add -A`.
7. Commit with a subject under 72 characters that says what changed, then a short body that says why. Describe only what is in the diff. Never use `--no-verify`.
8. Show the commit hash, the message, the files and anything left out. Do not push.
