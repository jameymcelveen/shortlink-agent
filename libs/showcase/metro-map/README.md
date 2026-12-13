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
- `motion`: lights per line and their speed in px per second, each as `[min, max]`.

## Icons

The icons are licensed Envato isometric packs. **Never commit the SVG files.** The repo holds only icon
ids and their measured anchors ([iso-icon-anchors.ts](src/lib/iso-icon-anchors.ts)).

- The component loads `<baseUrl>/<pack>/shadow/<id>.svg` at run time. `baseUrl` defaults to `iso-icons`;
  change it with `provideMetroIcons({ baseUrl })`.
- Local: `npm run icons:sync` copies the icons the map files use from `~/dev/assets/images/iso`
  (or `ISO_ICON_DIR`) into `apps/web/public/iso-icons/`, which git ignores.
- Deploy: the Deploy workflow checks out the private repo named by the `ISO_ICONS_REPO` variable
  (laid out like the local packs) with the `ISO_ICONS_TOKEN` secret, then runs `npm run icons:sync` on it
  before the build. Only the icons the maps use are copied into the site. Without the variable the deploy
  still runs and warns that the map ships without icons.
- A missing icon is not an error. The station shows its tile and ring without art, so a clean clone and
  CI still render every map.
- The yellow highlight `#f6d84c` in each icon is swapped for the home line color. Icons with no yellow
  get their lightest grey tinted instead. The night look remaps the greys to dark blues.

## How it renders

- The plane is tilted to true isometric with CSS (`rotateX(54.736deg) rotateZ(45deg)`). Lines are one flat
  SVG just above the ground. Each station is a low tile under the lines and a floor pad above them with
  see-through sides, so lines plug into the pad.
- Icons and labels are not tilted. They sit in flat layers at each station marker's screen position. Each
  icon is shifted by its anchor (the center of its footprint, measured from the art).
- Labels are glass pills. Each tries six spots and takes the first that touches no icon and no other label.
- Lights are SVG `animateMotion` circles. Each frame compares every light's phase with the stations'
  positions along the line and fires the ring pulse and border burst, at most once per 650 ms per station.

## Accessibility

The drawing has a text alternative (title, description and line names), a screen reader list of every
line's stops, a legend, and a pause button. With `prefers-reduced-motion`, motion starts paused and the
pulse and burst animations are off.

## Tests

`npx nx test metro-map` runs the geometry, validation, label, icon and component tests.
