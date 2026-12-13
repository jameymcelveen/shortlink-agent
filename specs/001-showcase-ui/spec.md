# Feature Specification: Showcase web app

**Feature Branch**: `001-showcase-ui`

**Created**: 2026-12-13

**Status**: Draft

**Input**: User description: "A SKY UX app that is a window onto the API and the process: a home page in the style of an isometric infographic, the live shortener, one page per skill, an animated metro map of the architecture, and slides. Build out the Angular app and deploy it to Azure."

Decisions come from Jamey's reviews of the showcase wireframes, the home page sketch and the metro map spike, all done on 2026-12-12 and 13. The slice plan is in [tasks/BACKLOG.md](../../tasks/BACKLOG.md) (slices 4 to 9). The design rules are in [docs/showcase/sky-ux-guide.md](../../docs/showcase/sky-ux-guide.md). The scenarios are in [features/showcase.feature](../../features/showcase.feature) and [features/sharing.feature](../../features/sharing.feature).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Shorten a link from the home page (Priority: P1)

A reviewer opens the site and lands on Home. The hero card is the real shortener. They paste a URL, choose Shorten it, and land on Overview with their new short link and its review status.

**Why this priority**: it is the product in one move, and it works before the agent exists.

**Independent Test**: deploy the API and the web app, shorten a link from Home, and follow the short URL.

**Acceptance Scenarios**:

1. **Given** I open the site, **When** the page loads, **Then** I am on Home and the hero card offers to shorten a link.
2. **Given** I am on Home, **When** I shorten a valid URL, **Then** Overview shows the short link and whether it is live or pending.
3. **Given** I am on Home, **When** I choose any other card, **Then** I am on that page's tab.

---

### User Story 2 - Find every skill one tab away (Priority: P1)

The tabs are Home, Overview, API explorer, Agent trace, Evals, Security demos, Architecture and How it's built. Each tab has its own address. How it's built holds vertical tabs for Dev workflow, Claude Code, and Practices and CI. Slides open full screen from a "Present slides" button in the header.

**Why this priority**: a reviewer has about 15 minutes and must not get lost.

**Independent Test**: open each tab by its address, and walk every tab with the keyboard alone.

**Acceptance Scenarios**:

1. **Given** any tab's address, **When** I open it, **Then** that tab is selected and its page shows.
2. **Given** a page that is not built yet, **When** I open it, **Then** it says plainly that it is coming next.

---

### User Story 3 - Ride the architecture metro map (Priority: P2)

The Architecture tab shows the system as an isometric metro map. Services sit on raised tiles. Each request path is a colored line, and sparks travel the lines. When a spark reaches a station, the station's ring pulses. Selecting a station explains it and links to its code.

**Why this priority**: it is the "glitzy" part of the demo, and it is reusable on other pages.

**Independent Test**: render the map from `docs/showcase/metro-map/architecture.map.json`, then check that labels never cover icons and that motion stops under reduced motion.

**Acceptance Scenarios**:

1. **Given** a map file, **When** the component renders it, **Then** every station sits on its own tile and no label covers an icon.
2. **Given** my system asks for reduced motion, **When** I open the map, **Then** nothing animates and every step is still shown.

---

### User Story 4 - Walk through how it was built (Priority: P2)

Dev workflow is an animated pipeline: a light moves from Brief through Spec Kit, Gherkin, failing tests, Build and Review to Ship, and a review that asks for changes sends it back to Build. Each stop shows a real excerpt from the repo with a link to the file, and the tools below light up while their stop is working. It can be paused and stepped with Back and Next, and with reduced motion it does not play on its own. Claude Code is a click-through walkthrough: a numbered step list styled like the SKY UX waterfall progress indicator, beside one step at a time with a word-for-word excerpt of the real file and a link to the whole file (ADR 0006). Practices and CI shows the pull request and release pipelines as numbered stages, marks where a person decides, and gives each practice a box that links to the file that enforces it.

**Why this priority**: the process is half of what the role asks for.

**Independent Test**: step through the Dev workflow from Brief to Ship and check each stop's file.

**Acceptance Scenarios**:

1. **Given** the Dev workflow, **When** I step to "Gherkin", **Then** a real scenario from `features/links.feature` shows, with a link to the file.

---

### User Story 5 - Visitors act only on their own links (Priority: P2)

A visitor can approve or reject only the links they created. Visitor links expire after 7 days. Jamey's personal links need his sign-in.

**Why this priority**: the site is open to the public, so one visitor must not publish another visitor's risky link.

**Independent Test**: scenarios in features/sharing.feature.

**Acceptance Scenarios**:

1. **Given** two visitors each have a pending link, **When** one tries to approve the other's link, **Then** the request is refused.
2. **Given** a visitor link is 8 days old, **When** someone opens it, **Then** they see that it has expired and are not redirected.

---

### User Story 6 - Reach it on the public internet (Priority: P1)

The web app is served from Azure Static Web Apps at agents-for-good.jamey.co and agents-for-good.jameymcelveen.com. The API and short links are served from Azure Container Apps at lnk.jamey.co, behind Cloudflare, for US traffic only.

**Why this priority**: Jamey wants deploys started now, so every later slice ships to a live URL.

**Independent Test**: a merge to main deploys both apps after a person approves the environment, and the health check on Overview shows the API is up.

**Acceptance Scenarios**:

1. **Given** a merge to main, **When** a person approves the deploy, **Then** both apps are updated, with no cloud secrets stored in GitHub.
2. **Given** a request from outside the US, **When** it reaches lnk.jamey.co, **Then** Cloudflare blocks it.

### Edge Cases

- The API is down: Home and Overview show a status line instead of failing silently.
- The agent's daily model call cap is reached: new links stay pending, and the page says the agent is resting until tomorrow.
- The licensed icons are not available in a build (for example, a fork): stations and cards fall back to plain shapes, and the build still passes.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The web app MUST use Angular and SKY UX (modern theme) in the Nx workspace, set up the way Blackbaud's get-started guide describes.
- **FR-002**: Home MUST be the landing route, and its hero card MUST create a real short link through the API.
- **FR-003**: Home's big numbers MUST come from real rules in the code (7 days, 1 person, 0 unguarded fetches). No invented stats.
- **FR-004**: The metro map MUST be one JSON-driven Angular standalone component in an Nx library, with no knowledge of any one page.
- **FR-005**: The repo MUST NOT contain the licensed icon SVGs. It holds icon ids, anchors and recolor rules only.
- **FR-006**: Every page MUST meet WCAG 2.2 AA and pass automated accessibility checks in CI.
- **FR-007**: Deploys MUST use GitHub OIDC, run only from main, and wait for a person to approve the environment.
- **FR-008**: The API MUST accept traffic only through Cloudflare, and allow CORS only from the two web hosts.

### Key Entities

- **Map**: a grid size, a theme, lines and stations.
- **Line**: an id, a name, a color and a route through station ids and bend cells.
- **Station**: an id, a label, a grid cell, a home line and an icon id.
- **Icon**: an id with an anchor (footprint center) and a bounding box, used to center art on a tile.
- **Link owner**: an anonymous creator token for a visitor, or Jamey's signed-in identity for personal links.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A first-time reviewer can shorten a link from Home in under 30 seconds.
- **SC-002**: Every showcase page is reachable in one click from Home or the tabs.
- **SC-003**: Zero automated accessibility violations on every page.
- **SC-004**: A merge to main reaches both public hosts within 15 minutes of the deploy approval.
- **SC-005**: Hosting stays under the $30 a month budget alert.

## Assumptions

- No SKY API account is needed. SKY UX packages are public on npm.
- The SKY UX fonts and icons load from Blackbaud's public CDN in production.
- The Azure core resources from the setup script (resource group, container app, static web app, Azure OpenAI deployment) already exist. This feature wires up CI and domains.
- Pages that need the agent (Agent trace, parts of Security demos and Evals) stay as placeholders until slice 2 lands.
