# Metro map component

Status: Jamey approved the spike on 2026-12-13. It is ready to become a real component in the app.
The spike itself is a private design canvas, because it embeds the licensed icons. Its source, minus the icons, is [metro-map/spike.html](metro-map/spike.html).

## Decision

Build it as a JSON-driven **Angular standalone component** in an Nx library. Add an **Angular Elements** export (`<metro-map>`) later, only once a non-Angular surface such as the slides or the Chrome extension needs it. Jamey picked this option on a decision card.

The architecture tour is the first page to use it, and several more demo pages will follow. Design the component so it knows nothing about any one page.

## Files

| File | What it is |
| --- | --- |
| `metro-map/architecture.map.json` | Draft data for the architecture tour. It is the first consumer and sets the JSON shape. |
| `metro-map/icon-anchors.json` | Per-icon footprint center and bounding box, keyed by icon id and measured from the art: `cx, cy, bbox{l,r,t,b}`, as fractions of the icon box. |
| `metro-map/spike.html` | Full spike source with the icons removed (`/*ICONS*/` placeholder). All the rendering logic lives here. |

## Suggested shape

- **Library:** `libs/showcase/metro-map` (name it to match the repo's Nx conventions)
  - `MetroMapComponent`: `input<MetroMap>()` takes the JSON; `input<'night' | 'day'>()` sets the theme.
  - `metro-map.model.ts`: types for the JSON (grid, lines, stations, motion).
  - `icon-registry.ts`: maps an icon id to a URL and its anchor. Never hard-code icon paths inside the component.
  - A pure geometry module with unit tests: cell to px, route path with rounded 45 degree bends, station fractions along a path, label collision placement.
- **First page:** the Architecture tab loads `architecture.map.json`.

## How the spike renders (keep these, they were hard won)

1. **Plane:** a 720 px div, `transform-style: preserve-3d`, tilted with `rotateX(54.736deg) rotateZ(45deg)` (true isometric). It has a 12 x 12 grid with 60 px cells. Lines join cell centers.
2. **Lines:** drawn in one flat SVG at `translateZ(8px)`, with rounded corners. The night look uses a glow filter with `filterUnits="userSpaceOnUse"`. A horizontal line has a zero-height bbox, which made the glow vanish without that fix.
3. **Station = two stacked blocks, both 54 px:**
   - The low tile (top at z 5) sits under the lines, so lines run across it.
   - The floor pad (z 5 to z 13) has see-through sides, so each line plugs into the pad.
   - The ring and the icon marker sit on the pad top.
   - Do not put an inset top highlight on rotated side faces. It renders as white lines on the bottom and right edges.
4. **Icons are not rotated.** Each icon is placed in a 2D overlay at its marker's `getBoundingClientRect()`, translated by `(x - size*cx, y - size*cy)` from `icon-anchors.json`, and z-indexed by screen y.
5. **Icon recolor:** swap the yellow `#f6d84c` for the home line color. Icons with no yellow tint `#dae0e5` instead. The night theme remaps the greys with the `NIGHT` map in the source.
6. **Labels:** glass pills (backdrop blur). The placer tries 6 candidate spots and checks each against every icon bbox and every placed label. A label must never cover an icon.
7. **Sparks:** 3 to 5 per line, each with a random speed (`len / rand(140, 260)` seconds), a random start and a flicker. Each is an SVG circle with a radial gradient (white core to line color to clear) and `mix-blend-mode: plus-lighter`.
8. **Arrival:** compare each spark's phase `((t - begin) % dur) / dur` against the station fractions. On arrival, pulse the pad ring and play `.border-burst.is-bursting`:
   - two rings, 1.15 s, `cubic-bezier(0,0,.2,1)`, scale 3.2, fast fade;
   - drawn as a 2D ellipse in the overlay (height = width * cos(tilt)), because Chrome hides the back half inside 3D;
   - throttled to once per 650 ms per station.
9. **Reduced motion:** pause the sparks and turn off the pulse and burst animations.

## Accessibility (WCAG 2.2 AA)

The spike already has a screen reader list of lines and stations, a play/pause toggle, and support for reduced motion. Keep all three. Give the map a text alternative and keep the legend.

## Icon license (must follow)

The icons are licensed Envato iso packs. **Never commit raw SVGs to this public repo.** Commit only icon ids and anchors. Only small PNGs of the icons the maps use, rendered per line color and look, are committed (Jamey's choice, 2026-12-13); see the library README. Finished static diagrams may be committed as PNG.

The packs are named `<pack>-NN.svg` in `<pack>/shadow` and `<pack>/flat` folders. The shadow pattern ids vary per file (`New_Pattern_Swatch_N`), so strip `url(#New_Pattern_Swatch_\d+)` before measuring anchors.

## Repo rules that apply

- Tests come first.
- Ask Jamey before adding any package. `@angular/elements` counts, when that step comes.
