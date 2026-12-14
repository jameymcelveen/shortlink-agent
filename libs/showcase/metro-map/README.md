# metro-map

An isometric, subway-style route map drawn from a JSON file. Stations sit on raised tiles in a grid,
colored lines run between them, and small lights travel the lines. A station pulses when a light
arrives. The Architecture tab is the first page to use it; other showcase pages can bring their own
map file.

```ts
import { MetroMapComponent, toMetroMap } from '@shortlink-agent/metro-map';
import data from './my-page.map.json';

const MAP = toMetroMap(data); // throws with the problems it finds if the file is wrong
```

```html
<sla-metro-map [map]="map" theme="night" />
```

## The map file

See [metro-map.schema.json](metro-map.schema.json), and
[architecture.map.json](../../../apps/web/src/app/pages/architecture/architecture.map.json) for a full example.

- `grid`: columns, rows and the cell size in px. Every station owns one cell.
- `lines`: an id, name, `#rrggbb` color and a `route` of station ids. Put a `{ "x": 10, "y": 4 }`
  cell in the route where the line should bend between stations. Bends are rounded.
- `stations`: an id, label, cell, home `line` (sets the tile and icon color) and an optional `icon` id.
- `motion`: lights per line and their speed in px per second, each as `[min, max]`. A line can set its
  own `motion` to override the map's.
- `blocked: true` on a line ends it short of its last station at a red no-entry marker, and the key shows
  the same marker. Use it for traffic that never gets through, such as an attack stopped at the API. The
  last route point must be a station, and that station does not count the line as one of its own.

## Icons

The icons are licensed Envato isometric packs. **Never commit the SVG files.** The repo holds icon ids,
measured anchors ([iso-icon-anchors.ts](src/lib/iso-icon-anchors.ts)) and small rendered PNGs of only
the icons the maps use, which count as part of the finished site rather than reusable source art.

The full process for adding or swapping an icon anywhere on the site (maps, page art, slides, the
Dev workflow) is in [docs/iso-icons.md](../../../docs/iso-icons.md).

- `npm run icons:render` reads every `*.map.json`, takes each icon from `~/dev/assets/images/iso`
  (or `ISO_ICON_DIR`), recolors it for its home line, and writes
  `apps/web/public/metro-icons/<id>.<rrggbb>.<night|day>.png` at 128 px. It prints an anchor for any
  icon that has none yet. It needs Node 24 and Playwright with Chromium (not a repo dependency).
- Commit the PNGs. Run the script again after adding an icon or changing a line color.
- The component loads those PNGs; change the folder with `provideMetroIcons({ baseUrl })`. A missing
  PNG is not an error: the station shows its tile and ring without art.
- Recoloring (in [icon-art.ts](src/lib/icon-art.ts), shared with the script): the yellow highlight
  `#f6d84c` becomes the home line color, icons with no yellow get their lightest grey tinted instead,
  and the night look remaps the greys to dark blues.

## How it renders

- The plane is tilted to true isometric with CSS (`rotateX(54.736deg) rotateZ(45deg)`). Lines are one flat
  SVG just above the ground. Each station is a low tile under the lines and a floor pad above them with
  see-through sides, so lines plug into the pad.
- Icons and labels are not tilted. They sit in flat layers at each station marker's screen position. Each
  icon is shifted by its anchor (the center of its footprint, measured from the art).
- Labels are glass pills. Each tries six spots and takes the first that touches no icon and no other label.
  When any label would still overlap another label or cover an icon (usually at narrow widths), the labels
  hide, a hint under the map says so, and a station's label shows on hover or tap. Layout runs again once the
  web fonts load, since they change label widths.
- Lights are SVG `animateMotion` circles. Each frame compares every light's phase with the stations'
  positions along the line and fires the ring pulse and border burst, at most once per 650 ms per station.

## Accessibility

The drawing has a text alternative (title, description and line names), a screen reader list of every
line's stops, a legend, and a pause button. With `prefers-reduced-motion`, motion starts paused and the
pulse and burst animations are off.

## Tests

`npx nx test metro-map` runs the geometry, validation, label, icon and component tests.
