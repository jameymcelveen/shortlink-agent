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
