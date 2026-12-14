import { MetroLine, MetroMap } from './metro-map.model';

/** A point on the flat plane in px. Route points that are stops carry the station id. */
export interface RoutePoint {
  readonly x: number;
  readonly y: number;
  readonly station?: string;
}

/** A drawn route: the SVG path data and samples along it for distance lookups. */
export interface Route {
  readonly d: string;
  readonly length: number;
  /** Points along the path with the distance from its start. */
  readonly samples: readonly { x: number; y: number; at: number }[];
}

/** How far along a line a station sits, from 0 to just under 1. */
export interface StationFraction {
  readonly station: string;
  readonly fraction: number;
}

/** Radius of the rounded 45 and 90 degree bends, in px. */
export const BEND_RADIUS = 34;

const CURVE_STEPS = 16;

/** The px center of a grid cell along one axis. */
export function cellCenter(cell: number, size: number): number {
  return cell * size + size / 2;
}

/** Turns a line's route of station ids and bend cells into px points. */
export function resolveRoute(map: MetroMap, line: MetroLine): RoutePoint[] {
  const size = map.grid.cell;
  return line.route.map((point) => {
    if (typeof point !== 'string') {
      return { x: cellCenter(point.x, size), y: cellCenter(point.y, size) };
    }
    const station = map.stations.find((s) => s.id === point);
    if (!station) {
      throw new Error(`${line.name} stops at unknown station "${point}".`);
    }
    return {
      x: cellCenter(station.x, size),
      y: cellCenter(station.y, size),
      station: station.id,
    };
  });
}

/**
 * Pulls the last point back toward the one before it by `by` px, but never
 * past the middle of that segment. The moved point is no longer a stop.
 * Used for blocked lines, which end short of their last station.
 */
export function trimEnd(points: readonly RoutePoint[], by: number): RoutePoint[] {
  const last = points[points.length - 1];
  const before = points[points.length - 2];
  if (!last || !before) {
    return [...points];
  }
  const dx = before.x - last.x;
  const dy = before.y - last.y;
  const len = Math.hypot(dx, dy);
  const k = len === 0 ? 0 : Math.min(by, len / 2) / len;
  return [...points.slice(0, -1), { x: last.x + dx * k, y: last.y + dy * k }];
}

const fmt = (n: number): string => String(Math.round(n * 100) / 100);

/**
 * Builds a path through the points with each corner rounded by a quadratic
 * curve. A corner never eats more than half of either segment.
 */
export function buildRoute(points: readonly RoutePoint[], radius: number): Route {
  if (points.length < 2) {
    throw new Error('A route needs at least two points.');
  }
  const samples: { x: number; y: number; at: number }[] = [];
  let at = 0;
  const push = (x: number, y: number): void => {
    const last = samples[samples.length - 1];
    if (last) {
      at += Math.hypot(x - last.x, y - last.y);
    }
    samples.push({ x, y, at });
  };
  const toward = (from: RoutePoint, corner: RoutePoint): [number, number] => {
    const dx = from.x - corner.x;
    const dy = from.y - corner.y;
    const len = Math.hypot(dx, dy);
    if (len === 0) {
      return [corner.x, corner.y];
    }
    const k = Math.min(radius, len / 2) / len;
    return [corner.x + dx * k, corner.y + dy * k];
  };

  const first = points[0];
  let d = `M${fmt(first.x)},${fmt(first.y)}`;
  push(first.x, first.y);
  for (let i = 1; i < points.length - 1; i++) {
    const corner = points[i];
    const [sx, sy] = toward(points[i - 1], corner);
    const [ex, ey] = toward(points[i + 1], corner);
    d += ` L${fmt(sx)},${fmt(sy)} Q${fmt(corner.x)},${fmt(corner.y)} ${fmt(ex)},${fmt(ey)}`;
    push(sx, sy);
    for (let step = 1; step <= CURVE_STEPS; step++) {
      const t = step / CURVE_STEPS;
      const u = 1 - t;
      push(
        u * u * sx + 2 * u * t * corner.x + t * t * ex,
        u * u * sy + 2 * u * t * corner.y + t * t * ey,
      );
    }
  }
  const last = points[points.length - 1];
  d += ` L${fmt(last.x)},${fmt(last.y)}`;
  push(last.x, last.y);
  return { d, length: at, samples };
}

/**
 * For each stop on a route, the share of the route's length before it.
 * The last stop is held just under 1 so a spark that wraps still reaches it.
 */
export function stationFractions(
  points: readonly RoutePoint[],
  route: Route,
): StationFraction[] {
  const result: StationFraction[] = [];
  for (const point of points) {
    if (!point.station) {
      continue;
    }
    let best = 0;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (const sample of route.samples) {
      const distance = Math.hypot(sample.x - point.x, sample.y - point.y);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = sample.at;
      }
    }
    const fraction = route.length === 0 ? 0 : best / route.length;
    result.push({ station: point.station, fraction: Math.min(fraction, 0.999) });
  }
  return result;
}

/** Every line that stops at each station, in the map's line order. */
export function stationLines(map: MetroMap): Map<string, MetroLine[]> {
  const result = new Map<string, MetroLine[]>();
  for (const line of map.lines) {
    const reached = line.blocked ? line.route.slice(0, -1) : line.route;
    for (const point of reached) {
      if (typeof point === 'string') {
        const list = result.get(point) ?? [];
        if (!list.includes(line)) {
          list.push(line);
        }
        result.set(point, list);
      }
    }
  }
  return result;
}
