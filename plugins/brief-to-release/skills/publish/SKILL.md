---
name: publish
description: Save the current work if needed, then push the branch and open a pull request. Running it is the owner's yes to push this branch once.
argument-hint: "[notes]"
disable-model-invocation: true
---

Publish the current branch. Running this is the owner's yes to commit and push this branch once. Notes, if any: $ARGUMENTS

1. Check the branch. If it is main, or no branch is checked out, stop and say so. Never publish main.
2. If git status shows work to save, follow every step of the `brief-to-release:save` skill except its "Do not push" line. If it stops, stop here too.
3. Show the commits that will go out: `git log --oneline origin/main..HEAD`. If any look unrelated to this slice, or contain a secret, stop and ask.
4. Push with `git push -u origin <branch>`. Never force, never use `--no-verify`, never push tags or another branch.
5. If the push is refused, show the message and stop. Do not look for a way around it.
6. Open a pull request with the slice name as the title and the slice's checkboxes in the body. Suggest a release label (`release:minor` for a new feature, none for a fix, `release:skip` for docs only) and let the owner choose.
7. Show the branch, the commits and the pull request link. Do not merge. Merging is the owner's call.
