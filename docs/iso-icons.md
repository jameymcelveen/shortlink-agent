# Adding and swapping iso icons

This guide is for any agent (or person) that wants to add an isometric icon to the site or swap one
that is already there. It covers where the art comes from, the one license rule, every place in the
repo that names an icon, how to render, and how to ship.

## The one rule

The icons are licensed Envato isometric packs. **Never commit an SVG from the packs, and never copy
one into the repo, a fixture or a test.** The repo holds only:

- icon ids (strings such as `security-46`) in the data files listed below,
- measured anchors for map icons, in `libs/showcase/metro-map/src/lib/iso-icon-anchors.ts`,
- rendered PNGs of exactly the icons the site uses, in `apps/web/public/`.

The render scripts read the SVGs from outside the repo and write PNGs into it. That is the only path.

## Where the icon library lives

The packs live outside the repo, by default at `~/dev/assets/images/iso` on the workstation that has
them. Set `ISO_ICON_DIR` to point the scripts somewhere else (for example a folder of staged copies in
a cloud container).

```
iso/
  index.html            browse every pack; click an icon to copy its path
  manifest.csv          pack,name,flat_source,shadow_source,match (numbered packs only)
  <pack>/index.html     browse one pack
  <pack>/shadow/<id>.svg   with a soft ground shadow (preferred when present)
  <pack>/flat/<id>.svg     no shadow
```

### Icon ids

An icon id is the SVG file name without `.svg`. The pack is the start of the id.

| Kind of pack | Example id | Where the script looks |
| --- | --- | --- |
| Numbered pack | `security-46`, `programming-26`, `tech-23` | `security/shadow/`, then `security/flat/` |
| Named pack | `ml-robot-head-monitor` | `ml/shadow/`, then `ml/flat/` |
| Scene pack | `career-development-scene-person-with-question-mark` | `career-development-scene/shadow/`, then `.../flat/` |

Scene packs (folders ending in `-scene` or `-scenes`) only ship a `flat/` folder of named pieces, plus a
`scene.svg` of the whole illustration. Use the named pieces, not `scene.svg`. Scene packs are not in
`manifest.csv`; list `<pack>/flat/` or open `<pack>/index.html` to see their names.

Ids must match `^[a-z]+-[a-z0-9-]+$`. The scripts reject anything else, so an id can never point
outside the icon folder. `iconSourcePaths()` in `libs/showcase/metro-map/src/lib/icon-art.ts` is the
single source of truth for where an id is looked up.

### Picking an icon

- Prefer simple, single-subject icons. Busy desk-and-person scenes read poorly at 104 px.
- The yellow highlight (`#f6d84c`) becomes the line color, so icons with one clear yellow part recolor
  best. Icons with no yellow get their lightest grey tinted instead.
- Check the icon in both looks after rendering (see Verify).

## Colors and the day and night looks

Every icon is rendered once per color and look. The palette follows the metro map lines:

| Color | Hex | Used for |
| --- | --- | --- |
| Blue | `#2f7bf6` | requests, code, the web app |
| Purple | `#a27bff` | the agent trace, people, human gates |
| Teal | `#19c2a8` | evals, the build loop |
| Orange | `#ff6a3d` | the agent and security |

`recolorIcon()` in `icon-art.ts` does the work and is shared by every script:

- day: yellow becomes the line color; the art keeps its light greys.
- night: yellow becomes the line color and the greys map to dark blues, with outlines turned light, so
  the icon reads on the dark theme.

The numbered packs and the scene packs use slightly different greys. Both sets are in the `NIGHT` table.
If a new pack renders with dark outlines that vanish on the night background, add its greys to
`LIGHT_GREY`, `NIGHT_GREYS` and `NIGHT` there, then re-render.

PNG names are `<id>.<rrggbb>.<day|night>.png`, built by `iconPngName()`.

## Where icons are named

Pick the file for the place you are changing. Each one is plain data.

### 1. Page art (boxes on the showcase pages)

- List: `apps/web/src/app/pages/iso-art/page-art.ts`, the `PAGE_ART` map. Each entry is
  `name: { icon, color }`.
- Use in a template: `<sla-iso-art name="evalRun" />`. The component picks the day or night PNG from
  the color mode; pass `look="night"` for art on an always-dark surface.
- Rendered to `apps/web/public/page-art/` at 192 px (shown at 104 px).
- To swap an icon, change the `icon` of the entry. To add one, add an entry and use it in a template.

### 2. Slides

- Deck: `apps/web/src/app/pages/slides/slides.deck.ts`. A slide, step or card takes
  `art: art('<icon id>', 'blue' | 'purple' | 'teal' | 'orange')`.
- `deckArt()` in the same file lists every icon the deck names; the render script reads it.
- Rendered to `apps/web/public/slide-art/` at 256 px.
- The deck file has no imports on purpose (the render script loads it straight into Node). Keep it that
  way.

### 3. Metro maps

- Maps: every `*.map.json` under `apps/` and `libs/` (today
  `apps/web/src/app/pages/architecture/architecture.map.json` and
  `apps/web/src/app/pages/overview/how-it-fits.map.json`).
- A station takes `"icon": "<id>"` and is colored by its home `line`.
- Rendered to `apps/web/public/metro-icons/` at 128 px.
- Map icons also need an anchor (the center of the icon's footprint) in
  `libs/showcase/metro-map/src/lib/iso-icon-anchors.ts`. `icons:render` measures any new icon and
  prints a line to paste in. Commit the numbers, never the art.
- Schema and rules: `libs/showcase/metro-map/README.md` and `metro-map.schema.json`.

### 4. The Dev workflow animation

- Data: `apps/web/src/app/pages/how-its-built/dev-workflow/dev-workflow.workflow.json`. Each stop
  takes `"icon"` and its own `"color"`.
- Rendered with the metro icons, to `apps/web/public/metro-icons/`.

## Render

Two scripts, both in `tools/iso-icons/`:

| Command | Reads | Writes |
| --- | --- | --- |
| `npm run icons:render` | `*.map.json`, `*.workflow.json` | `public/metro-icons/` (128 px) and anchor hints |
| `npm run icons:render-pages` | `page-art.ts`, `deckArt()` in `slides.deck.ts` | `public/page-art/` (192 px), `public/slide-art/` (256 px) |

Requirements:

- Node 22.6 or later with `--experimental-strip-types` (the scripts import `.ts` files), or Node 24
  where that is on by default.
- Playwright with Chromium where you run it. Playwright is not a dependency of this repo; do not add
  it.

```sh
# On the workstation with the packs
npm run icons:render-pages

# Anywhere else, with the needed SVGs copied to a scratch folder in the same <pack>/<flat|shadow>/ layout
ISO_ICON_DIR=/path/to/iso node --experimental-strip-types tools/iso-icons/render-page-art.mjs
ISO_ICON_DIR=/path/to/iso node --experimental-strip-types tools/iso-icons/render-icons.mjs
```

You only need the SVGs for the icons you changed. The scripts print `miss` for the rest and exit with
status 1, but they never delete or overwrite a PNG they could not render, so the committed art stays.
Check that the `png` lines name the icons you meant to render.

Keep the scratch folder outside the repo, and delete it when you are done.

## Verify

1. `git status` shows only new or changed PNGs under `apps/web/public/` plus your data change. No
   `.svg` file anywhere in the diff.
2. Look at both looks of each new PNG, the day one on white and the night one on `#0a111c`.
3. Remove PNGs that nothing names any more (search the repo for the id first: one icon can be named on
   a map, a page and a slide).
4. Run the web checks: `npx nx affected -t build lint test`. Icon id and PNG name rules are covered by
   `npx nx test metro-map`.
5. Open the page (or `/slides?slide=N`) in light and dark mode and look at it.

## X-ray

The SKY UX X-ray toggle already lists page art as a custom component (`sla-iso-art` in
`apps/web/src/app/xray/xray-catalog.ts`). Adding or swapping icons needs no catalog change. Only a new
custom component needs a new catalog entry.

## Ship

1. Work on a branch, never on `main`.
2. Commit the data change and the PNGs together, as the identity in `git config user.email`. Never
   bypass the hooks.
3. Open a pull request. CI runs build, lint and test.
4. On merge with green CI, the Release workflow tags, releases and deploys. Icon swaps are a patch by
   default; add `release:skip` if the change should wait for the next release.

## Checklist for one swap

- [ ] Found the icon in `index.html` and noted its id.
- [ ] Changed the id (and color, if needed) in the right data file.
- [ ] Rendered with the matching script; the `png` lines name the new icon.
- [ ] Looked at the day and night PNGs.
- [ ] Removed PNGs nothing names any more.
- [ ] No SVG in the diff.
- [ ] `npx nx affected -t build lint test` passes.
- [ ] Pull request opened from a branch.
