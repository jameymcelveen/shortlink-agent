#!/usr/bin/env python3
"""Claude Code PreToolUse hook: refuse file edits and git changes while this repo is on main.

Exit code 2 blocks the tool call and shows the message to Claude. This reads commands as text, so it
is a guardrail against mistakes. It does not catch every way a shell command can change a file.
"""

import json
import os
import re
import subprocess
import sys

GIT_CHANGE = re.compile(
    r"\bgit((?:\s+(?:-[Cc]\s+\S+|-\S+))*)\s+(add|rm|mv|commit|am|cherry-pick|revert|push)\b"
)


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


def main():
    event = json.load(sys.stdin)
    cwd = event.get("cwd") or os.getcwd()
    project = os.environ.get("CLAUDE_PROJECT_DIR") or cwd
    tool_input = event.get("tool_input", {})

    if event.get("tool_name") == "Bash":
        for match in GIT_CHANGE.finditer(tool_input.get("command", "")):
            target = re.search(r"-C\s+(\S+)", match.group(1))
            folder = os.path.join(cwd, target.group(1).strip("'\"")) if target else cwd
            if on_main(folder, project):
                block(f"git {match.group(2)}")
        return

    path = tool_input.get("file_path") or tool_input.get("notebook_path")
    if path and on_main(os.path.dirname(os.path.join(cwd, path)), project):
        block("file change")


if __name__ == "__main__":
    main()
