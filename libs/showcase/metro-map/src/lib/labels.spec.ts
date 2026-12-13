import { placeLabels, Rect } from './labels';

const overlaps = (a: Rect, b: Rect): boolean =>
  a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;

function spot(placed: Map<string, Rect>, id: string): Rect {
  const rect = placed.get(id);
  if (!rect) {
    throw new Error(`No spot for ${id}`);
  }
  return rect;
}

const icon = (l: number, t: number, size = 40): Rect => ({
  l,
  t,
  r: l + size,
  b: t + size,
});

describe('placeLabels', () => {
  const bounds = { width: 600, height: 400 };

  it('never puts a label over an icon when a free spot exists', () => {
    const icons = [icon(100, 100), icon(150, 80)];
    const placed = placeLabels(
      [{ id: 'a', x: 120, y: 120, size: 40, icon: icons[0], width: 80, height: 20 }],
      icons,
      bounds,
    );
    const label = spot(placed, 'a');
    for (const i of icons) {
      expect(overlaps(label, i)).toBe(false);
    }
  });

  it('keeps two labels apart', () => {
    const icons = [icon(100, 100), icon(110, 160)];
    const placed = placeLabels(
      [
        { id: 'a', x: 120, y: 120, size: 40, icon: icons[0], width: 90, height: 20 },
        { id: 'b', x: 130, y: 180, size: 40, icon: icons[1], width: 90, height: 20 },
      ],
      icons,
      bounds,
    );
    expect(overlaps(spot(placed, 'a'), spot(placed, 'b'))).toBe(false);
  });

  it('stays inside the stage', () => {
    const icons = [icon(0, 0)];
    const placed = placeLabels(
      [{ id: 'a', x: 20, y: 20, size: 40, icon: icons[0], width: 80, height: 20 }],
      icons,
      bounds,
    );
    const a = spot(placed, 'a');
    expect(a.l).toBeGreaterThanOrEqual(4);
    expect(a.t).toBeGreaterThanOrEqual(4);
  });
});
