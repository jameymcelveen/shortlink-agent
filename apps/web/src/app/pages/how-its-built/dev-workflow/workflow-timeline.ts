/** One stop on the dev workflow, read from dev-workflow.workflow.json. */
export interface WorkflowStation {
  readonly id: string;
  readonly label: string;
  readonly icon: string;
  readonly color: string;
  readonly caption: string;
  /** What the stop says when it shows red. Only stops that can fail have one. */
  readonly failCaption?: string;
  readonly artifact: {
    readonly file: string;
    readonly lines: readonly string[];
  };
}

/** A tool that does the work at one or more stops. */
export interface WorkflowTool {
  readonly name: string;
  readonly does: string;
  readonly where: string;
  readonly stations: readonly string[];
}

export interface WorkflowData {
  readonly repoUrl: string;
  readonly stations: readonly WorkflowStation[];
  readonly tools: readonly WorkflowTool[];
}

export type StopState = 'queued' | 'live' | 'failed' | 'done';

/**
 * One beat of the animation: the light sits on a stop. A failed beat shows
 * the stop red. A repair beat reaches its stop over the repair arc.
 */
export interface Beat {
  readonly station: string;
  readonly kind: 'live' | 'failed' | 'repair';
}

/**
 * The story the animation tells: brief, spec, scenarios, red tests, build,
 * a review that asks for changes, a fix, a review that passes, then ship.
 */
export const BEATS: readonly Beat[] = [
  { station: 'brief', kind: 'live' },
  { station: 'spec', kind: 'live' },
  { station: 'gherkin', kind: 'live' },
  { station: 'tests', kind: 'failed' },
  { station: 'build', kind: 'live' },
  { station: 'review', kind: 'failed' },
  { station: 'build', kind: 'repair' },
  { station: 'review', kind: 'live' },
  { station: 'ship', kind: 'live' },
];

/** The beat after the last one: every stop done and the release out. */
export const FINISHED = BEATS.length;

/**
 * The beat a jump to a stop lands on: the stop's first visit, or the current
 * beat when the light is already on that stop. -1 when no beat visits it.
 */
export function beatFor(station: string, current: number): number {
  if (BEATS[current]?.station === station) {
    return current;
  }
  return BEATS.findIndex((b) => b.station === station);
}

/** The state of every stop at a beat, in station order. */
export function stopStates(
  stations: readonly WorkflowStation[],
  beat: number,
): StopState[] {
  if (beat >= FINISHED) {
    return stations.map(() => 'done');
  }
  const current = BEATS[beat];
  const at = stations.findIndex((s) => s.id === current.station);
  return stations.map((_, i) => {
    if (i < at) {
      return 'done';
    }
    if (i > at) {
      return 'queued';
    }
    return current.kind === 'failed' ? 'failed' : 'live';
  });
}

/**
 * A tool is live or failed while any of its stops is. It is done when all
 * of its stops are done, and queued until then.
 */
export function toolState(
  tool: WorkflowTool,
  stations: readonly WorkflowStation[],
  states: readonly StopState[],
): StopState {
  const mine = stations
    .map((s, i) => (tool.stations.includes(s.id) ? states[i] : null))
    .filter((s): s is StopState => s !== null);
  if (mine.includes('failed')) {
    return 'failed';
  }
  if (mine.includes('live')) {
    return 'live';
  }
  return mine.length > 0 && mine.every((s) => s === 'done') ? 'done' : 'queued';
}

/** Checks the workflow file once at load, so a typo fails loudly in tests. */
export function toWorkflow(data: WorkflowData): WorkflowData {
  const ids = new Set(data.stations.map((s) => s.id));
  for (const beat of BEATS) {
    if (!ids.has(beat.station)) {
      throw new Error(`The animation stops at "${beat.station}", which has no station.`);
    }
  }
  for (const tool of data.tools) {
    for (const id of tool.stations) {
      if (!ids.has(id)) {
        throw new Error(`Tool "${tool.name}" names "${id}", which has no station.`);
      }
    }
  }
  return data;
}
