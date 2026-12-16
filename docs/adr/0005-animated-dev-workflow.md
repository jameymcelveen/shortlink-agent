# ADR 0005: The Dev workflow page is an animated pipeline

Date: 2026-12-13
Status: accepted (I asked for it; open to change on review)
Reviewed and approved: 2026-12-15

## Context
The plan was a click-through walkthrough on the SKY UX waterfall progress indicator. SKY meant that
component for setup tasks a person finishes over several sittings, not for watching a process. I then
shared an animation of a pipeline (stops on pads, a moving light, a repair loop, tool cards whose status
changes) and asked for the dev workflow told that way with the iso icons.

## Decision
- Dev workflow is a custom Angular component: seven stops (Brief, Spec Kit, Gherkin, Failing tests, Build,
  Review, Ship), a light that moves between them, and a repair arc from Review back to Build.
- Each stop shows a real excerpt from slice 1 with a link to the file, and tool cards change from Queued to
  Live, Red or Done. The data lives in `dev-workflow.workflow.json`.
- Icons are the same committed PNGs as the metro map, rendered by `npm run icons:render`.
- Play, Back and Next are SKY buttons, and each tool card's state (Queued, Live, Red, Done) is a SKY
  label (ADR 0008). With reduced motion, or when the browser cannot say, it does not play on its own, and
  transitions and pulses are off.
- Claude Code keeps the waterfall walkthrough.

## Why
A moving pipeline shows the loop (red tests first, a review that sends work back) in a few seconds, which a
step list cannot. We gave up the modal with the full file; each stop links to the file on GitHub instead.
