import { buildView } from './metro-view';
import { MetroMap } from './metro-map.model';

const map: MetroMap = {
  id: 'v',
  title: 'View test',
  grid: { cols: 6, rows: 4, cell: 60 },
  lines: [
    { id: 'a', name: 'A line', color: '#2f7bf6', route: ['s1', 's2'] },
    { id: 'b', name: 'B line', color: '#ff6a3d', route: ['s2', { x: 5, y: 3 }] },
  ],
  stations: [
    { id: 's1', label: 'One', x: 0, y: 0, line: 'a' },
    { id: 's2', label: 'Two', x: 3, y: 0, line: 'b', icon: 'security-46' },
  ],
  motion: { sparksPerLine: [2, 2], speed: [100, 100] },
};

describe('buildView', () => {
  const view = buildView(map, 'mm-1', () => 0.5);

  it('sizes the plane from the grid', () => {
    expect(view.width).toBe(360);
    expect(view.height).toBe(240);
  });

  it('gives every line ids that are unique to this map instance', () => {
    expect(view.lines.map((l) => l.pathId)).toEqual(['mm-1-r-a', 'mm-1-r-b']);
  });

  it('times sparks from the route length and the speed range', () => {
    const a = view.lines[0];
    expect(a.sparks).toHaveLength(2);
    // 180 px at 100 px per second.
    expect(a.sparks[0].dur).toBeCloseTo(1.8, 5);
    expect(a.sparks[0].begin).toBeLessThanOrEqual(0);
  });

  it('centers each tile in its cell and colors it by home line', () => {
    const two = view.stations[1];
    expect(two.left).toBeCloseTo(180 + 3, 5);
    expect(two.top).toBeCloseTo(3, 5);
    expect(two.color).toBe('#ff6a3d');
    expect(two.lines.map((l) => l.id)).toEqual(['a', 'b']);
  });
});
