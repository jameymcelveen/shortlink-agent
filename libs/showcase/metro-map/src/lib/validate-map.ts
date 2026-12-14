import { iconSourcePath } from './icon-art';
import { MetroMap } from './metro-map.model';

const HEX = /^#[0-9a-f]{6}$/i;

/**
 * Checks a map file for mistakes a person makes by hand: unknown ids,
 * cells off the grid, two stations in one cell, bad colors and stations
 * no line reaches. Returns plain sentences, empty when the map is fine.
 */
export function validateMap(map: MetroMap): string[] {
  const errors: string[] = [];
  const { cols, rows } = map.grid;
  const lineIds = new Set(map.lines.map((l) => l.id));
  const stationIds = new Set(map.stations.map((s) => s.id));
  const reached = new Set<string>();
  const inGrid = (x: number, y: number): boolean =>
    Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < cols && y < rows;

  for (const line of map.lines) {
    if (!HEX.test(line.color)) {
      errors.push(`Line "${line.id}" color "${line.color}" is not a #rrggbb hex.`);
    }
    if (line.route.length < 2) {
      errors.push(`Line "${line.id}" needs at least two route points.`);
    }
    if (line.blocked && typeof line.route[line.route.length - 1] !== 'string') {
      errors.push(`Blocked line "${line.id}" must end at a station.`);
    }
    for (const point of line.route) {
      if (typeof point === 'string') {
        reached.add(point);
        if (!stationIds.has(point)) {
          errors.push(`Line "${line.id}" stops at unknown station "${point}".`);
        }
      } else if (!inGrid(point.x, point.y)) {
        errors.push(`Line "${line.id}" bends at ${point.x},${point.y}, outside the grid.`);
      }
    }
  }

  const cells = new Map<string, string>();
  for (const station of map.stations) {
    if (!lineIds.has(station.line)) {
      errors.push(`Station "${station.id}" has unknown home line "${station.line}".`);
    }
    if (!inGrid(station.x, station.y)) {
      errors.push(`Station "${station.id}" is outside the ${cols} by ${rows} grid.`);
    }
    const key = `${station.x},${station.y}`;
    const other = cells.get(key);
    if (other) {
      errors.push(`Station "${station.id}" shares cell ${key} with "${other}".`);
    } else {
      cells.set(key, station.id);
    }
    if (station.icon !== undefined) {
      try {
        iconSourcePath(station.icon);
      } catch {
        errors.push(`Station "${station.id}" icon "${station.icon}" is not an icon id such as security-46.`);
      }
    }
    if (!reached.has(station.id)) {
      errors.push(`No line stops at station "${station.id}".`);
    }
  }
  return errors;
}

/**
 * Turns parsed JSON into a map, or throws with the problems it found.
 * Shape problems are reported first; the deeper checks run once the shape is right.
 * Use it on a map file before handing it to the component.
 */
export function toMetroMap(data: unknown): MetroMap {
  const problems: string[] = [];
  const record = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);
  if (!record(data)) {
    throw new Error('A metro map must be a JSON object.');
  }
  if (typeof data['id'] !== 'string' || typeof data['title'] !== 'string') {
    problems.push('A map needs a string id and title.');
  }
  const grid = data['grid'];
  if (
    !record(grid) ||
    typeof grid['cols'] !== 'number' ||
    typeof grid['rows'] !== 'number' ||
    typeof grid['cell'] !== 'number'
  ) {
    problems.push('A map needs a grid with numeric cols, rows and cell.');
  }
  const lines = data['lines'];
  const stations = data['stations'];
  if (!Array.isArray(lines) || !Array.isArray(stations)) {
    problems.push('A map needs lines and stations arrays.');
  } else {
    lines.forEach((line: unknown, i) => {
      if (
        !record(line) ||
        typeof line['id'] !== 'string' ||
        typeof line['name'] !== 'string' ||
        typeof line['color'] !== 'string' ||
        !Array.isArray(line['route'])
      ) {
        problems.push(`Line ${i + 1} needs a string id, name and color and a route array.`);
      }
    });
    stations.forEach((station: unknown, i) => {
      if (
        !record(station) ||
        typeof station['id'] !== 'string' ||
        typeof station['label'] !== 'string' ||
        typeof station['line'] !== 'string' ||
        typeof station['x'] !== 'number' ||
        typeof station['y'] !== 'number'
      ) {
        problems.push(`Station ${i + 1} needs a string id, label and line and numeric x and y.`);
      }
    });
  }
  const theme = data['theme'];
  if (theme !== undefined && theme !== 'night' && theme !== 'day') {
    problems.push(`Theme "${String(theme)}" must be night or day.`);
  }
  if (problems.length === 0) {
    problems.push(...validateMap(data as unknown as MetroMap));
  }
  if (problems.length > 0) {
    throw new Error(`Metro map "${String(data['id'])}" has problems:\n- ${problems.join('\n- ')}`);
  }
  return data as unknown as MetroMap;
}
