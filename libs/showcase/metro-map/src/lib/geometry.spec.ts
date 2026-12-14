import {
  buildRoute,
  cellCenter,
  resolveRoute,
  stationFractions,
  stationLines,
  trimEnd,
} from './geometry';
import { MetroMap } from './metro-map.model';

const map: MetroMap = {
  id: 'test',
  title: 'Test map',
  grid: { cols: 12, rows: 12, cell: 60 },
  lines: [
    {
      id: 'a',
      name: 'A line',
      color: '#2f7bf6',
      route: ['one', 'two', { x: 10, y: 4 }, 'three'],
    },
    { id: 'b', name: 'B line', color: '#ff6a3d', route: ['two', 'three'] },
  ],
  stations: [
    { id: 'one', label: 'One', x: 1, y: 1, line: 'a' },
    { id: 'two', label: 'Two', x: 4, y: 1, line: 'a' },
    { id: 'three', label: 'Three', x: 10, y: 6, line: 'b' },
  ],
};

describe('cellCenter', () => {
  it('puts a cell at its middle in px', () => {
    expect(cellCenter(0, 60)).toBe(30);
    expect(cellCenter(4, 60)).toBe(270);
  });
});

describe('resolveRoute', () => {
  it('turns station ids and bend cells into px points', () => {
    const points = resolveRoute(map, map.lines[0]);
    expect(points).toEqual([
      { x: 90, y: 90, station: 'one' },
      { x: 270, y: 90, station: 'two' },
      { x: 630, y: 270 },
      { x: 630, y: 390, station: 'three' },
    ]);
  });

  it('names the line and the station when an id is unknown', () => {
    const bad = { ...map.lines[0], route: ['one', 'nope'] };
    expect(() => resolveRoute(map, bad)).toThrow(/A line.*nope/);
  });
});

describe('buildRoute', () => {
  it('draws a straight line with no bends', () => {
    const route = buildRoute(
      [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
      ],
      34,
    );
    expect(route.d).toBe('M0,0 L100,0');
    expect(route.length).toBeCloseTo(100, 5);
  });

  it('rounds each bend with a quadratic curve', () => {
    const route = buildRoute(
      [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 100, y: 100 },
      ],
      34,
    );
    expect(route.d).toBe('M0,0 L66,0 Q100,0 100,34 L100,100');
    // Shorter than the sharp corner, longer than the straight cut.
    expect(route.length).toBeLessThan(200);
    expect(route.length).toBeGreaterThan(66 + 66 + 48);
  });

  it('never rounds past half of a short segment', () => {
    const route = buildRoute(
      [
        { x: 0, y: 0 },
        { x: 20, y: 0 },
        { x: 20, y: 20 },
      ],
      34,
    );
    expect(route.d).toBe('M0,0 L10,0 Q20,0 20,10 L20,20');
  });
});

describe('stationFractions', () => {
  it('finds how far along the line each station sits', () => {
    const points = resolveRoute(map, map.lines[1]);
    const route = buildRoute(points, 34);
    const fractions = stationFractions(points, route);
    expect(fractions.map((f) => f.station)).toEqual(['two', 'three']);
    expect(fractions[0].fraction).toBe(0);
    // The last stop sits at the end, held just under 1 so a wrap still fires it.
    expect(fractions[1].fraction).toBeCloseTo(0.999, 3);
  });

  it('places a stop on a straight run in proportion to its distance', () => {
    const points = [
      { x: 0, y: 0, station: 'a' },
      { x: 30, y: 0, station: 'b' },
      { x: 120, y: 0, station: 'c' },
    ];
    const fractions = stationFractions(points, buildRoute(points, 34));
    expect(fractions[1].fraction).toBeCloseTo(0.25, 1);
  });
});

describe('stationLines', () => {
  it('lists every line that stops at each station, in line order', () => {
    const lines = stationLines(map);
    expect(lines.get('two')?.map((l) => l.id)).toEqual(['a', 'b']);
    expect(lines.get('one')?.map((l) => l.id)).toEqual(['a']);
  });

  it('leaves out the station a blocked line never reaches', () => {
    const blocked: MetroMap = {
      ...map,
      lines: [...map.lines, { id: 'x', name: 'X line', color: '#e5484d', route: ['one', 'two'], blocked: true }],
    };
    const lines = stationLines(blocked);
    expect(lines.get('one')?.map((l) => l.id)).toEqual(['a', 'x']);
    expect(lines.get('two')?.map((l) => l.id)).toEqual(['a', 'b']);
  });
});

describe('trimEnd', () => {
  it('pulls the last point back along the last segment and drops its station', () => {
    const points = trimEnd(
      [
        { x: 0, y: 0, station: 'a' },
        { x: 100, y: 0 },
        { x: 100, y: 200, station: 'b' },
      ],
      50,
    );
    expect(points).toEqual([
      { x: 0, y: 0, station: 'a' },
      { x: 100, y: 0 },
      { x: 100, y: 150 },
    ]);
  });

  it('never pulls back past the point before', () => {
    const points = trimEnd([{ x: 0, y: 0 }, { x: 30, y: 0, station: 'b' }], 50);
    expect(points[1]).toEqual({ x: 15, y: 0 });
  });
});
