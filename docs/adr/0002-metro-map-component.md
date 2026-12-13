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

Icons are licensed, so the repo holds only icon ids and measured anchors. The component loads the SVGs at
run time from a folder that the deploy fills, and draws a station without art when an icon is missing.

## Why
A component keeps SKY UX, routing and tests in one place, and JSON lets each page bring its own map
without code. We gave up a framework-free web component for now; adding `@angular/elements` later is a
small step. The library is not buildable on its own, so its tests run through the web app's build
(`buildTarget: web:build:development`) instead of adding ng-packagr or Analog packages.
