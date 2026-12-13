# Specs

Each slice gets a folder `specs/NNN-slug/` with three short files. Spec Kit writes these for you when it is installed. Without it, copy the shapes below.

## spec.md
- **What and why:** the user-facing behavior in two or three sentences.
- **Scenarios:** the Gherkin scenario titles this slice adds.
- **Out of scope:** what this slice will not do.
- **Open questions:** anything the owner must decide.

## plan.md
- **Technical context:** stack, versions, test tools.
- **Design:** the types, endpoints or modules this slice adds, and why.
- **Risks:** security, data and performance notes.

## tasks.md
A numbered list, tests first:
1. Scenario and step bindings (red)
2. Unit tests (red)
3. Implementation (green)
4. Checks: the four commands in .claude/brief-to-release.json
