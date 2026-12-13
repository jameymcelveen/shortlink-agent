# ADR 0002: Metro map as a JSON-driven Angular component

Date: 2026-12-13
Status: accepted

## Context
The architecture tour needs an animated, isometric route map, and several other showcase pages want the
same look. The approved spike was one hand-written HTML page with the data inside its script.

## Decision
Build it as a standalone Angular component in an Nx library (`libs/showcase/metro-map`) that takes a
JSON map file. Geometry, label placement, icon recoloring and map validation are pure functions with
unit tests. Export it as a custom element with Angular Elements later, only when a non-Angular page
(the slides or the Chrome extension) needs it.

Icons are licensed, so the repo never holds the SVGs. It holds icon ids, measured anchors and small
PNGs of only the icons the maps use, rendered once per line color and look by `npm run icons:render`.
Jamey chose this on 2026-12-13 over pulling SVGs from a private repo at deploy: a demo needs no token,
and a rendered PNG is part of the finished site, not reusable source art. The component draws a station
without art when a PNG is missing.

## Why
A component keeps SKY UX, routing and tests in one place, and JSON lets each page bring its own map
without code. We gave up a framework-free web component for now; adding `@angular/elements` later is a
small step. The library is not buildable on its own, so its tests run through the web app's build
(`buildTarget: web:build:development`) instead of adding ng-packagr or Analog packages.
