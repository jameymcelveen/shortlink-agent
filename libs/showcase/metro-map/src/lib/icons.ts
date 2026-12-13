import { MetroTheme } from './metro-map.model';
import { Rect } from './labels';

/**
 * Where an icon's footprint center sits in its square box, and the box
 * around the drawn art. All values are fractions of the icon size.
 */
export interface IconAnchor {
  readonly cx: number;
  readonly cy: number;
  readonly bbox: { readonly l: number; readonly r: number; readonly t: number; readonly b: number };
}

/** Used when an icon has no measured anchor yet. */
export const DEFAULT_ANCHOR: IconAnchor = {
  cx: 0.5,
  cy: 0.68,
  bbox: { l: 0, r: 1, t: 0, b: 1 },
};

const ICON_ID = /^([a-z]+)-[a-z0-9-]+$/;

/**
 * The icon's path inside the icon set: <pack>/shadow/<id>.svg.
 * Ids are checked so a map file can never point outside the icon folder.
 */
export function iconPath(id: string): string {
  const match = ICON_ID.exec(id);
  if (!match) {
    throw new Error(`"${id}" is not an icon id such as security-46.`);
  }
  return `${match[1]}/shadow/${id}.svg`;
}

/** The icon's drawn area on screen, for an icon of `size` px whose anchor sits at x, y. */
export function iconBox(x: number, y: number, size: number, anchor: IconAnchor): Rect {
  const { cx, cy, bbox } = anchor;
  return {
    l: x + (bbox.l - cx) * size,
    r: x + (bbox.r - cx) * size,
    t: y + (bbox.t - cy) * size,
    b: y + (bbox.b - cy) * size,
  };
}

/** Blends color a toward color b by k, from 0 to 1. Both are #rrggbb. */
export function mixHex(a: string, b: string, k: number): string {
  const parse = (hex: string): number[] =>
    [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const from = parse(a);
  const to = parse(b);
  return (
    '#' +
    from
      .map((v, i) => Math.round(v * (1 - k) + to[i] * k).toString(16).padStart(2, '0'))
      .join('')
  );
}

/** The highlight yellow every icon in the iso packs uses. */
const HIGHLIGHT = /#f6d84c/gi;
const LIGHT_GREY = /#dae0e5\b/gi;
const TINT = '#TINT';
const NIGHT_GREYS = /#(fff(?:fff)?|dae0e5|c2c7cc|969a9e|5f646b|373a3a)\b/gi;
const NIGHT: Readonly<Record<string, string>> = {
  '#fff': '#22344a',
  '#ffffff': '#22344a',
  '#dae0e5': '#2c4260',
  '#c2c7cc': '#1d2d42',
  '#969a9e': '#3b5576',
  '#5f646b': '#132033',
  '#373a3a': '#bfe0ff',
};

/**
 * Paints an icon in its line color. The yellow highlight becomes the line
 * color. An icon with no yellow gets its lightest grey tinted instead, so
 * every station still reads as part of its line. The night look remaps
 * the greys to dark blues.
 */
export function recolorIcon(svg: string, color: string, theme: MetroTheme): string {
  const night = theme === 'night';
  const hasHighlight = /#f6d84c/i.test(svg);
  let out = svg.replace(HIGHLIGHT, color);
  if (!hasHighlight) {
    out = out.replace(LIGHT_GREY, TINT);
  }
  if (night) {
    out = out.replace(NIGHT_GREYS, (m) => NIGHT[m.toLowerCase()] ?? m);
  }
  return out.replace(
    /#TINT/g,
    mixHex(color, night ? '#0a111c' : '#ffffff', night ? 0.35 : 0.5),
  );
}
