import {
  BEND_RADIUS,
  buildRoute,
  cellCenter,
  resolveRoute,
  StationFraction,
  stationFractions,
  stationLines,
} from './geometry';
import { MetroLine, MetroMap } from './metro-map.model';

/** One moving light on a line. Times are in seconds on the SVG clock. */
export interface Spark {
  readonly dur: number;
  readonly begin: number;
  readonly r: number;
  readonly flicker: number;
  /** The last phase seen, from 0 to 1, or -1 before the first frame. */
  last: number;
}

export interface LineView {
  readonly line: MetroLine;
  readonly pathId: string;
  readonly gradientId: string;
  readonly d: string;
  readonly stops: readonly StationFraction[];
  readonly sparks: Spark[];
}

export interface StationView {
  readonly id: string;
  readonly label: string;
  readonly icon?: string;
  /** Home line color. */
  readonly color: string;
  /** Tile position on the flat plane, top left, in px. */
  readonly left: number;
  readonly top: number;
  readonly lines: readonly MetroLine[];
}

export interface MetroView {
  readonly width: number;
  readonly height: number;
  readonly cell: number;
  readonly lines: readonly LineView[];
  readonly stations: readonly StationView[];
}

/** Tile size as a share of the cell. 54 of 60 px in the spike. */
export const TILE_SHARE = 0.9;

const DEFAULT_SPARKS: readonly number[] = [3, 5];
const DEFAULT_SPEED: readonly number[] = [140, 260];

/**
 * Works out everything the template draws from a map file. Random spark
 * timing comes from `random` so tests can pin it.
 */
export function buildView(map: MetroMap, uid: string, random: () => number = Math.random): MetroView {
  const { cols, rows, cell } = map.grid;
  const between = (range: readonly number[]): number =>
    range[0] + random() * ((range[1] ?? range[0]) - range[0]);
  const sparkCount = map.motion?.sparksPerLine ?? DEFAULT_SPARKS;
  const speed = map.motion?.speed ?? DEFAULT_SPEED;

  const lines = map.lines.map((line): LineView => {
    const points = resolveRoute(map, line);
    const route = buildRoute(points, BEND_RADIUS);
    const sparks: Spark[] = [];
    const count = Math.round(between(sparkCount));
    for (let i = 0; i < count; i++) {
      const dur = route.length / between(speed);
      sparks.push({
        dur,
        begin: -random() * dur,
        r: 13 + random() * 8,
        flicker: 0.18 + random() * 0.27,
        last: -1,
      });
    }
    return {
      line,
      pathId: `${uid}-r-${line.id}`,
      gradientId: `${uid}-sp-${line.id}`,
      d: route.d,
      stops: stationFractions(points, route),
      sparks,
    };
  });

  const colors = new Map(map.lines.map((l) => [l.id, l.color]));
  const usedBy = stationLines(map);
  const tile = cell * TILE_SHARE;
  const stations = map.stations.map(
    (s): StationView => ({
      id: s.id,
      label: s.label,
      icon: s.icon,
      color: colors.get(s.line) ?? '#888888',
      left: cellCenter(s.x, cell) - tile / 2,
      top: cellCenter(s.y, cell) - tile / 2,
      lines: usedBy.get(s.id) ?? [],
    }),
  );

  return { width: cols * cell, height: rows * cell, cell, lines, stations };
}
