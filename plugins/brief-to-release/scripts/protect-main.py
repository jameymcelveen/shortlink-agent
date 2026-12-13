#!/usr/bin/env python3
"""Claude Code PreToolUse hook: refuse file edits and git changes while the repo is on main.

It only acts in projects set up with the brief-to-release plugin, which have a
.claude/brief-to-release.json file. Everywhere else it does nothing.

Exit code 2 blocks the tool call and shows the message to Claude. Shell commands are read as
text: the hook follows `cd`, `git -C` and quoting, but it does not catch every way a shell
command can write a file (a redirect such as `echo x > file` passes). It is a guardrail against
mistakes. The git hooks in .githooks/ and branch protection on GitHub are the hard checks.
"""

import json
import os
import shlex
import subprocess
import sys

CONFIG = os.path.join(".claude", "brief-to-release.json")
CHANGE_VERBS = {
    "add", "rm", "mv", "commit", "am", "cherry-pick", "revert", "push",
    "merge", "pull", "rebase", "reset", "apply", "stash", "tag",
}
SEPARATORS = {"&&", "||", ";", "|", "&", "\n"}


def git(folder, *args):
    result = subprocess.run(["git", "-C", folder, *args], capture_output=True, text=True, check=False)
    return result.stdout.strip() if result.returncode == 0 else None


def common_dir(folder):
    path = git(folder, "rev-parse", "--path-format=absolute", "--git-common-dir")
    return os.path.realpath(path) if path else None


def on_main(folder, project):
    while not os.path.isdir(folder) and os.path.dirname(folder) != folder:
        folder = os.path.dirname(folder)
    repo = common_dir(folder)
    if repo is None or repo != common_dir(project):
        return False
    return git(folder, "symbolic-ref", "--short", "HEAD") == "main"


def block(action):
    print(
        f"BLOCKED: {action} on main. main is protected. "
        "Run git switch -c <name> as its own command first.",
        file=sys.stderr,
    )
    sys.exit(2)


def segments(command):
    """Split a shell command into simple commands, keeping quoted words whole."""
    lexer = shlex.shlex(command, posix=True, punctuation_chars=";&|")
    lexer.whitespace_split = True
    lexer.commenters = ""
    current = []
    for token in lexer:
        if token in SEPARATORS or set(token) <= set(";&|"):
            if current:
                yield current
            current = []
        else:
            current.append(token)
    if current:
        yield current


def git_change(words, cwd):
    """Return (folder, verb) when the words are a git command that changes history."""
    if not words or os.path.basename(words[0]) != "git":
        return None
    folder = cwd
    i = 1
    while i < len(words) and words[i].startswith("-"):
        if words[i] == "-C" and i + 1 < len(words):
            folder = os.path.join(folder, os.path.expanduser(words[i + 1]))
            i += 2
        elif words[i] == "-c" and i + 1 < len(words):
            i += 2
        else:
            i += 1
    if i < len(words) and words[i] in CHANGE_VERBS:
        return folder, words[i]
    return None


def check_bash(command, cwd, project):
    try:
        parts = list(segments(command))
    except ValueError:
        # Unbalanced quotes: the shell would refuse it too. Check the whole line as words.
        parts = [command.split()]
    for words in parts:
        if words and words[0] in ("cd", "pushd") and len(words) > 1:
            cwd = os.path.join(cwd, os.path.expanduser(words[1]))
            continue
        found = git_change(words, cwd)
        if found and on_main(found[0], project):
            block(f"git {found[1]}")


def main():
    project = os.environ.get("CLAUDE_PROJECT_DIR") or os.getcwd()
    try:
        event = json.load(sys.stdin)
    except ValueError:
        if os.path.isfile(os.path.join(project, CONFIG)):
            print("BLOCKED: the main-branch guard could not read this tool call.", file=sys.stderr)
            sys.exit(2)
        return

    cwd = event.get("cwd") or os.getcwd()
    project = os.environ.get("CLAUDE_PROJECT_DIR") or cwd
    if not os.path.isfile(os.path.join(project, CONFIG)):
        return
    tool_input = event.get("tool_input") or {}

    if event.get("tool_name") == "Bash":
        check_bash(tool_input.get("command", ""), cwd, project)
        return

    path = tool_input.get("file_path") or tool_input.get("notebook_path")
    if path and on_main(os.path.dirname(os.path.join(cwd, path)), project):
        block("file change")


if __name__ == "__main__":
    main()
