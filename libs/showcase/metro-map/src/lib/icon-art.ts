// Icon ids, file names and recoloring for the iso icon art. This file has
// no imports on purpose: the render script (tools/iso-icons/render-icons.mjs)
// loads it straight into Node, so the PNGs in the repo and the rules here
// can never drift apart.

const ICON_ID = /^([a-z]+)-[a-z0-9-]+$/;
const HEX = /^#[0-9a-f]{6}$/i;

/** The pack folder and source path of an icon: <pack>/shadow/<id>.svg. */
export function iconSourcePath(id: string): string {
  const match = ICON_ID.exec(id);
  if (!match) {
    throw new Error(`"${id}" is not an icon id such as security-46.`);
  }
  return `${match[1]}/shadow/${id}.svg`;
}

/**
 * Every place an icon's SVG may live, best first. Most packs are named by
 * one word (security-46 lives in security/), but scene packs carry hyphens
 * in their names (career-development-scene-signpost lives in
 * career-development-scene/), so each leading run of words is tried as the
 * pack. Each pack is tried with shadows first, then flat, because some
 * packs (ml and the scene packs) only ship a flat folder.
 */
export function iconSourcePaths(id: string): string[] {
  iconSourcePath(id);
  const words = id.split('-');
  const paths: string[] = [];
  for (let n = 1; n < words.length; n++) {
    const pack = words.slice(0, n).join('-');
    paths.push(`${pack}/shadow/${id}.svg`, `${pack}/flat/${id}.svg`);
  }
  return paths;
}

/**
 * The file name of one rendered icon: <id>.<rrggbb>.<theme>.png. Each icon
 * is rendered once per line color and look, so the map never recolors at
 * run time. Ids and colors are checked so a map file can never point
 * outside the icon folder.
 */
export function iconPngName(id: string, color: string, theme: 'night' | 'day'): string {
  iconSourcePath(id);
  if (!HEX.test(color)) {
    throw new Error(`"${color}" is not a #rrggbb color.`);
  }
  return `${id}.${color.slice(1).toLowerCase()}.${theme}.png`;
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
// The scene packs (career-development-scene and friends) draw with a
// slightly different grey set: #ebedef, #d7dce0, #b4b9bf and #3a3a3a.
const LIGHT_GREY = /#(dae0e5|d7dce0)\b/gi;
const NIGHT_GREYS =
  /#(fff(?:fff)?|ebedef|dae0e5|d7dce0|c2c7cc|b4b9bf|969a9e|5f646b|373a3a|3a3a3a)\b/gi;
const NIGHT: Readonly<Record<string, string>> = {
  '#fff': '#22344a',
  '#ffffff': '#22344a',
  '#ebedef': '#22344a',
  '#dae0e5': '#2c4260',
  '#d7dce0': '#2c4260',
  '#c2c7cc': '#1d2d42',
  '#b4b9bf': '#1d2d42',
  '#969a9e': '#3b5576',
  '#5f646b': '#132033',
  '#373a3a': '#bfe0ff',
  '#3a3a3a': '#bfe0ff',
};

/**
 * Paints an icon in its line color. The yellow highlight becomes the line
 * color. An icon with no yellow gets its lightest grey tinted instead, so
 * every station still reads as part of its line. The night look remaps
 * the greys to dark blues.
 */
export function recolorIcon(svg: string, color: string, theme: 'night' | 'day'): string {
  const night = theme === 'night';
  const hasHighlight = /#f6d84c/i.test(svg);
  let out = svg.replace(HIGHLIGHT, color);
  if (!hasHighlight) {
    out = out.replace(LIGHT_GREY, '#TINT');
  }
  if (night) {
    out = out.replace(NIGHT_GREYS, (m) => NIGHT[m.toLowerCase()] ?? m);
  }
  return out.replace(/#TINT/g, mixHex(color, night ? '#0a111c' : '#ffffff', night ? 0.35 : 0.5));
}
