---
description: Save the current work if needed, then push the branch to origin
disable-model-invocation: true
---
Publish the current branch. Running /publish is the owner's yes to commit and to push this branch once. Extra notes from the owner, if any: $ARGUMENTS

1. Check the branch. If it is main, or no branch is checked out, stop and say so. Never publish main.
2. If git status shows work to save, read .claude/commands/save.md and follow all its steps except its "Do not push" line. If it stops for any reason, stop here too and do not push.
3. If there is nothing to save, go on to the push.
4. Show the commits that will go out: git log --oneline origin/main..HEAD. If any look unrelated to this branch, or contain a secret, stop and ask.
5. Run git push -u origin <branch> with the branch name written out. Never force, never use --no-verify, never push tags or another branch.
6. If the push is refused or denied, show the message and stop. Do not look for a way around it.
7. Show the branch, the commits pushed and anything left out. Do not open or merge a pull request unless the owner asks.
