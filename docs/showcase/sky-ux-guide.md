# SKY UX guide for the showcase pages

How each page follows Blackbaud's own SKY UX setup and design guidance. Read before building any page.
Sources, read on 2026-12-12: the SKY UX [get started](https://developer.blackbaud.com/skyux/learn/develop/get-started)
guide and every page under [Design](https://developer.blackbaud.com/skyux/design) (principles, guidelines, styles).

## Do we need a Blackbaud account?

No. The SKY UX packages are MIT licensed and published on the public npm registry
(`@skyux/packages` 15.19.1, peer `@angular/core` ^22.2.3). The theme fonts and icons come from Blackbaud's
public CDN. A Blackbaud developer account and subscription key are only needed to call SKY API (Blackbaud's
data APIs), which this project does not use. Two parts of the design site are internal only: the
detailed AI design guidelines and the spot illustration library. We follow the public parts and say so.

## Setup, the Blackbaud way

- `ng add @skyux/packages --skip-confirmation` installs the common libraries. `ng update @skyux/packages` updates them all.
- In the app's build options, the SKY stylesheets come first: `@skyux/theme/css/sky.css`, then `@skyux/theme/css/themes/modern/styles.css`, then our own styles.
- Install each component's package with `--save-exact`, as the guide does.
- Lint with `eslint-config-skyux` (needs angular-eslint) and its Stylelint rules.
- Test with `@skyux-sdk/vitest` matchers (`toBeAccessible`, `toBeVisible`, `toHaveText`) and SKY UX test harnesses.
- Give Claude Code current docs with Blackbaud's `skyux-sidekick` agent skill (or the Context7 library `/blackbaud/skyux-skills`). This is also a good story for the Claude Code page: we used the vendor's own agent tooling.
- Version note: the guide asks for Angular CLI 22, Node 20.19 and npm 10. This repo runs Node 24 and npm 11 because npm 10 crashes on this tree. Keep that recorded in an ADR rather than hidden.

## The three principles, applied

1. **Focus on the workflow.** Keep users in context: the API explorer shows the response next to the request, and the trace opens beside the review queue. Structure around tasks ("Shorten a link", "Review pending links"), not around the database.
2. **Empower users.** Provide a starting point: Overview is an action hub with needs-attention items and common actions. Offload work: the explorer pre-fills examples and builds the curl command. Scaffolding for growth: inline help explains evals, traces and SSRF for a reviewer who is new to them.
3. **Clean, cohesive interface.** Attention drives behavior: one primary button per page, status indicators only where they matter (a pending link, a failed eval), not on everything. Optimize for the ecosystem: standard SKY components first, custom work only for the architecture tour.

## Page patterns

| Page | SKY UX pattern | Main components |
| --- | --- | --- |
| Home | Landing page, boxes in a fluid grid | hero box with an input box and one primary button, card boxes that link to each tab, key info for the three big numbers |
| Overview | Action hub | page header, needs attention list, action buttons (up to three secondary), boxes in a fluid grid |
| API explorer | List page with expandable items | repeater (expandable), input box, status indicator, box for the response |
| Agent trace | Split view page | split view, repeater, summary action bar (Approve primary, Reject secondary), flyout for page details |
| Evals and monitoring | Action hub with data | key info, boxes in a fluid grid, data visualization colors |
| Security demos | Boxes in a fluid grid | box, alert, status indicator, toast for results of background calls |
| Architecture | Custom, inside a page: the metro map component | flyout for node details, vertical tabs for the two views |
| How it's built | Vertical tabs, one per process page | Dev workflow: custom animated pipeline with Play, Back and Next buttons (ADR 0005). Claude Code: waterfall progress indicator as a click-through walkthrough, step actions open a modal with the real file. Practices and CI: page sections, description list |
| Slides | Full-screen page | horizontal progress indicator, key info for big numbers |

## Content rules

- Sentence case for titles, labels and buttons. Page titles are short and say what the page is for.
- Active voice, short sentences, common contractions are fine in help text. Use one term for one thing: "short link", "agent review", "pending".
- Errors: short title, then why it happened and what to do. No humor, few "please" or "sorry", no "you can't" blame. Use the error component for page errors and toasts for background work, like an agent run that finishes after you leave the page.
- Do not rely on color or position alone to tell an error or a status.

## Visual style

- Typography classes only (`sky-theme-font-heading-1` and friends); one h1 per page; real headings, never bold text pretending to be one.
- Spacing comes from the 8 point scale and SKY margin classes, not hand-made pixel values.
- Elevation classes: raised for boxes, overlay for flyouts, popovers, modals and toasts.
- Color: text and status colors come from SKY classes and custom properties so light and dark mode both work. Charts use the SKY data visualization colors.
- Responsive: fluid grid with the column drop pattern; container mixins only when the grid cannot do it.
- Motion: only to explain change (entering a flyout, a step finishing, a request moving through the tour). Eased curves, never linear moves, few animations at once, and none under prefers-reduced-motion.
- Help: prefer empty-state help and inline help. Use popovers sparingly.

## AI in the UI

Blackbaud's AI design guideline is internal; only its topic list is public: AI as opt-in, UI labels and content,
keep humans in the loop, icons and human-AI interaction.
This project already keeps a human in the loop: the agent proposes, a person approves anything risky. Label
agent output as the agent's, show its reason, and make the human decision the primary action.

## Decisions from the design review (2026-12-12 and 13)

- Home is the landing page. Its look follows a colorful isometric infographic: white boxes on a light grey page, big numbers, and blue, orange, purple and teal accents. Accent text must still pass 4.5:1, so the bright orange and teal are for art and fills, with darker shades for text.
- Icons are licensed iso art, recolored per card at build time and served as PNGs. Each icon also has an anchor (the center of its footprint) so it sits centered on a tile. Never commit the raw SVGs.
- The waterfall progress indicator is used on purpose for the walkthroughs. SKY designed it for setup tasks done over several sittings, at about 400 px wide, as the only content on the page. We keep the width and the step actions and note the stretch in an ADR.
- Slides open full screen from a "Present slides" button in the header, outside the tab shell.
- The metro map's night look (dark ground, glowing lines) is the default for the tour; the day look must work in light mode. Motion stops under prefers-reduced-motion.
