/**
 * The JSON shape of a metro map. A map is a square grid of cells. Stations
 * own one cell each, and lines run from cell center to cell center.
 * The component knows nothing about any one page: every page brings its
 * own map file in this shape.
 */
export interface MetroMap {
  /** A stable id, also used to keep SVG ids unique on the page. */
  readonly id: string;
  /** Read by screen readers as the map's name. */
  readonly title: string;
  /** Optional plain sentence that sums up the map for screen readers. */
  readonly description?: string;
  readonly grid: MetroGrid;
  /** The look to start in. The component's theme input wins when set. */
  readonly theme?: MetroTheme;
  readonly lines: readonly MetroLine[];
  readonly stations: readonly MetroStation[];
  readonly motion?: MetroMotion;
}

export type MetroTheme = 'night' | 'day';

export interface MetroGrid {
  readonly cols: number;
  readonly rows: number;
  /** Cell size in px on the flat plane. The spike used 60. */
  readonly cell: number;
}

/** A bend in a route: a cell the line turns at, with no station. */
export interface MetroCell {
  readonly x: number;
  readonly y: number;
}

/** A route point is a station id or a bend cell. */
export type MetroRoutePoint = string | MetroCell;

export interface MetroLine {
  readonly id: string;
  readonly name: string;
  /** A hex color such as #2f7bf6. */
  readonly color: string;
  readonly route: readonly MetroRoutePoint[];
  /**
   * A blocked line stops short of its last station and ends at a block
   * marker, such as an attack that never gets past the API. Its lights
   * run to the marker and start over.
   */
  readonly blocked?: boolean;
  /** Lights and speed for this line alone. Falls back to the map's motion. */
  readonly motion?: MetroMotion;
}

export interface MetroStation {
  readonly id: string;
  readonly label: string;
  readonly x: number;
  readonly y: number;
  /** The home line sets the tile and icon color. */
  readonly line: string;
  /** An icon id from the icon set, such as security-46. Optional. */
  readonly icon?: string;
}

export interface MetroMotion {
  /** Sparks per line, as [min, max]. */
  readonly sparksPerLine?: readonly number[];
  /** Spark speed in px per second, as [min, max]. */
  readonly speed?: readonly number[];
}
