# ADR 0008: Use official SKY UX components instead of look-alikes

Date: 2026-12-13
Status: accepted (I asked for it)
Reviewed and approved: 2026-12-15

## Context
Some pages were built overnight with no new packages allowed, so a few parts were drawn by hand to look like
SKY UX: the Claude Code step list copied the waterfall progress indicator, and several pages had their own
badges, key and value lists and arrow glyphs. The Chrome extension popup copied SKY colors into its own CSS.
I asked for the real components wherever SKY UX has one, and said official `@skyux/*` packages are fine.

## Decision
- Claude Code uses `@skyux/progress-indicator` in waterfall (vertical) mode. Back, Next and Start over are
  the indicator's own nav and reset buttons, and the page follows `progressChanges`. The current step's
  excerpt sits in a SKY box beside it. We override two SKY rules so the indicator sits in a column instead
  of centered on an empty page.
- Badges are `sky-label`: the Dev workflow tool states and the "person" tag on Practices and CI stages.
- Term and value lists are `sky-description-list`: the agent trace facts, the security demo results and
  the API explorer's response and payment headers.
- The slide deck's Previous and Next arrows are `sky-icon`.
- The Chrome extension stays Angular-free. Its build copies the two `@skyux/theme` stylesheets the web app
  loads, the buttons are `sky-btn`, the body carries the SKY theme classes (light or dark to match the
  browser), and `popup.css` uses only SKY design tokens. The manifest allows fonts from the SKY UX CDN only.

## Kept on purpose
- Dev workflow animation, metro map and slides are custom visuals SKY UX has no component for (ADR 0002,
  ADR 0005). They use SKY buttons, labels, icons and tokens inside.
- The slide deck's progress dots: the SKY progress indicator is for tasks a person completes, not for paging
  through slides.
- The Evals case table stays a plain table. The SKY data grid needs AG Grid, a large package for 12 rows.
- The header navigation and the home page cards follow my sketches; SKY UX has no top nav for a
  public site like this one.
- The API explorer endpoint list and the agent trace run list are lists of buttons. A SKY vertical tabset
  would fit the API explorer, but it would change the page layout, so that is left for a later pass.

## Why
Real components keep the pages in step with SKY UX releases, give accessibility and theming for free, and
are what a reviewer from Blackbaud will recognize. We gave up a little visual control: SKY labels are
brighter than the old badges, and the waterfall needs the SKY UX icon font to draw its check marks.
