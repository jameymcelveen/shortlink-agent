/** A screen rectangle: left, right, top and bottom edges in px. */
export interface Rect {
  readonly l: number;
  readonly r: number;
  readonly t: number;
  readonly b: number;
}

/** One label to place next to its station's icon. */
export interface LabelRequest {
  readonly id: string;
  /** The station marker on screen. */
  readonly x: number;
  readonly y: number;
  /** The icon size on screen. */
  readonly size: number;
  /** The icon's drawn area on screen. */
  readonly icon: Rect;
  readonly width: number;
  readonly height: number;
}

const GAP = 6;
const EDGE = 4;

const hit = (a: Rect, b: Rect): boolean =>
  a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;

/** Slides a rectangle back inside the stage, keeping its size. */
function clamp(r: Rect, bounds: { readonly width: number; readonly height: number }): Rect {
  const w = r.r - r.l;
  const h = r.b - r.t;
  const l = Math.max(EDGE, Math.min(r.l, bounds.width - EDGE - w));
  const t = Math.max(EDGE, Math.min(r.t, bounds.height - EDGE - h));
  return { l, t, r: l + w, b: t + h };
}

/**
 * Places each label at the first of six spots around its station (slid
 * back inside the stage when it hangs off an edge) that touches no icon
 * and no label placed before it.
 * If none is free, it takes the first spot that at least clears every icon,
 * because a label must never cover an icon.
 */
export function placeLabels(
  labels: readonly LabelRequest[],
  icons: readonly Rect[],
  bounds: { readonly width: number; readonly height: number },
): Map<string, Rect> {
  const placed = new Map<string, Rect>();
  const taken: Rect[] = [];
  for (const label of labels) {
    const { x, y, size, icon, width: w, height: h } = label;
    const candidates: Rect[] = [
      [icon.r + GAP, y - h / 2 - size * 0.2],
      [icon.l - GAP - w, y - h / 2 - size * 0.2],
      [x + size * 0.3, y + size * 0.25 + GAP],
      [x - size * 0.3 - w, y + size * 0.25 + GAP],
      [x - w / 2, icon.t - h - GAP],
      [x - w / 2, icon.b + GAP],
    ].map(([l, t]) => clamp({ l, t, r: l + w, b: t + h }, bounds));
    const clearOfIcons = (r: Rect): boolean => !icons.some((i) => hit(r, i));
    const pick =
      candidates.find((r) => clearOfIcons(r) && !taken.some((d) => hit(r, d))) ??
      candidates.find(clearOfIcons) ??
      candidates[0];
    taken.push(pick);
    placed.set(label.id, pick);
  }
  return placed;
}

/**
 * True when any placed label overlaps another label or covers an icon.
 * The map hides its labels then and shows one at a time on hover or tap.
 */
export function labelsCrowded(spots: ReadonlyMap<string, Rect>, icons: readonly Rect[]): boolean {
  const rects = [...spots.values()];
  return rects.some(
    (r, i) => icons.some((icon) => hit(r, icon)) || rects.slice(i + 1).some((o) => hit(r, o)),
  );
}
