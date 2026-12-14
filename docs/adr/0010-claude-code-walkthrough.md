# ADR 0010: The Claude Code walkthrough links files instead of opening modals

Date: 2026-12-13
Status: superseded in part by ADR 0008 (the step list is now the real SKY UX waterfall; the excerpts and GitHub links stay)
Numbering: this was a second 0006 until 2026-12-13. It took the next free number, so it is older than 0007 to 0009.

## Context
The plan for the Claude Code page was a click-through walkthrough on the SKY UX waterfall progress
indicator, where each step's action opens the real file in a SKY modal. Neither `@skyux/progress-indicator`
nor `@skyux/modals` is a direct dependency, and new packages need my yes. I asked for the remaining
pages to be finished without me.

## Decision
- The walkthrough is a numbered step list beside one step at a time, styled like the waterfall indicator:
  a marker per step joined by a line, a check once a step is done. Back and Next are SKY buttons, and the
  step body is a SKY box.
- Each step shows a word-for-word excerpt of its file inline, with a link to the whole file on GitHub,
  the same choice ADR 0005 made for Dev workflow. The excerpts live in `claude-code.steps.ts`.
- Practices and CI is plain SKY boxes in a responsive CSS grid, with the two pipelines drawn as numbered
  stages and the stages where a person decides marked.

## Why
No new packages, and the excerpt is visible without a click, which suits a page people skim. If I want
the real SKY waterfall and modals, adding `@skyux/progress-indicator` and `@skyux/modals` swaps the step
list and adds a "View the whole file" modal without changing the step data.
