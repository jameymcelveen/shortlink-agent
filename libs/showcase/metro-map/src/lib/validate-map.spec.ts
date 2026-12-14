import { MetroMap } from './metro-map.model';
import { toMetroMap, validateMap } from './validate-map';

const good: MetroMap = {
  id: 'ok',
  title: 'Fine',
  grid: { cols: 4, rows: 4, cell: 60 },
  lines: [{ id: 'a', name: 'A', color: '#112233', route: ['s1', 's2'] }],
  stations: [
    { id: 's1', label: 'One', x: 0, y: 0, line: 'a' },
    { id: 's2', label: 'Two', x: 3, y: 0, line: 'a' },
  ],
};

describe('validateMap', () => {
  it('accepts a well formed map', () => {
    expect(validateMap(good)).toEqual([]);
  });

  it('reports a route that names an unknown station', () => {
    const map = {
      ...good,
      lines: [{ ...good.lines[0], route: ['s1', 'ghost'] }],
    };
    expect(validateMap(map)).toContain(
      'Line "a" stops at unknown station "ghost".',
    );
  });

  it('reports a station whose home line does not exist', () => {
    const map = {
      ...good,
      stations: [good.stations[0], { ...good.stations[1], line: 'zzz' }],
    };
    expect(validateMap(map)).toContain(
      'Station "s2" has unknown home line "zzz".',
    );
  });

  it('reports cells outside the grid and stations sharing a cell', () => {
    const map = {
      ...good,
      stations: [
        good.stations[0],
        { ...good.stations[1], x: 0, y: 0 },
        { id: 's3', label: 'Three', x: 9, y: 1, line: 'a' },
      ],
    };
    const errors = validateMap(map);
    expect(errors).toContain('Station "s2" shares cell 0,0 with "s1".');
    expect(errors).toContain('Station "s3" is outside the 4 by 4 grid.');
  });

  it('reports a bad color and a station no line stops at', () => {
    const map = {
      ...good,
      lines: [{ ...good.lines[0], color: 'blue' }],
      stations: [
        ...good.stations,
        { id: 's4', label: 'Four', x: 2, y: 2, line: 'a' },
      ],
    };
    const errors = validateMap(map);
    expect(errors).toContain('Line "a" color "blue" is not a #rrggbb hex.');
    expect(errors).toContain('No line stops at station "s4".');
  });

  it('reports a blocked line that does not end at a station', () => {
    const map: MetroMap = {
      ...good,
      lines: [
        ...good.lines,
        { id: 'x', name: 'X', color: '#e5484d', route: ['s1', { x: 2, y: 3 }], blocked: true },
      ],
    };
    expect(validateMap(map)).toEqual(['Blocked line "x" must end at a station.']);
  });
});

describe('toMetroMap', () => {
  it('returns a good map unchanged', () => {
    expect(toMetroMap(good)).toBe(good);
  });

  it('lists every problem in one error', () => {
    const bad = { ...good, theme: 'neon', lines: [{ ...good.lines[0], color: 'red' }] };
    expect(() => toMetroMap(bad)).toThrow(/neon/);
    expect(() => toMetroMap({ id: 'x' })).toThrow(/grid.*\n.*lines/s);
  });

  it('reports a badly shaped line or station instead of crashing', () => {
    expect(() => toMetroMap({ ...good, lines: [null], stations: [{ id: 's1' }] })).toThrow(
      /Line 1 needs.*\n.*Station 1 needs/s,
    );
  });

  it('reports an icon id that is not a valid id', () => {
    const map = { ...good, stations: [{ ...good.stations[0], icon: '../x' }, good.stations[1]] };
    expect(validateMap(map)).toContain(
      'Station "s1" icon "../x" is not an icon id such as security-46.',
    );
  });

  it('refuses something that is not an object', () => {
    expect(() => toMetroMap([])).toThrow('must be a JSON object');
  });
});
