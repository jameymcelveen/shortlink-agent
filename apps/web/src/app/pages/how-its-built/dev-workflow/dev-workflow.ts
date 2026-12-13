import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { MetroIconRegistry } from '@shortlink-agent/metro-map';
import { SkyLabelModule, type SkyLabelType } from '@skyux/indicators';
import { CodeLines } from '../../../code/code-lines';
import { ColorModeService } from '../../../shell/color-mode';
import workflowData from './dev-workflow.workflow.json';
import {
  BEATS,
  beatFor,
  FINISHED,
  StopState,
  stopStates,
  toolState,
  toWorkflow,
} from './workflow-timeline';

/** Checked once at load, so a broken workflow file fails loudly in tests. */
export const DEV_WORKFLOW = toWorkflow(workflowData);

/** How long the light rests on each stop, and on the finished pipeline. */
const BEAT_MS = 3000;
const FINISHED_MS = 5000;
const TYPE_MS = 120;
const ARC_STEP_MS = 70;

/** The drawing's coordinate space. The SVG scales to the page width. */
const VIEW_W = 1000;
const VIEW_H = 270;
const ICON = 92;
const PAD_Y = [190, 214, 186, 210, 222, 192, 210];
const ARC_TOP = 22;
/** Each stop's clickable area is this wide, centered on its pad. */
const HIT_W = 116;

interface Point {
  readonly x: number;
  readonly y: number;
}

const STATE_LABEL: Record<StopState, string> = {
  queued: 'Queued',
  live: 'Live',
  failed: 'Red',
  done: 'Done',
};

/** Each tool's state is shown with a SKY UX label in the matching tone. */
const STATE_TONE: Record<StopState, SkyLabelType> = {
  queued: 'info',
  live: 'warning',
  failed: 'danger',
  done: 'success',
};

/**
 * The Dev workflow as a moving pipeline: a light travels from the brief to
 * the release, each stop's file types itself out, and the tools below light
 * up as their stop is working. A review that asks for changes sends the
 * light back to Build over the repair arc. With reduced motion the
 * animation does not play on its own; Back and Next step through it.
 */
@Component({
  selector: 'sla-dev-workflow',
  imports: [CodeLines, SkyLabelModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dev-workflow.html',
  styleUrl: './dev-workflow.scss',
})
export class DevWorkflow {
  protected readonly workflow = DEV_WORKFLOW;
  protected readonly view = `0 0 ${VIEW_W} ${VIEW_H}`;
  protected readonly icon = ICON;
  protected readonly stateLabel = STATE_LABEL;
  protected readonly stateTone = STATE_TONE;
  protected readonly lastBeat = FINISHED;
  protected readonly releaseLine = ['make release VERSION=vX.Y.Z'];

  /** Where the light is: an index into BEATS, or FINISHED. */
  protected readonly beat = signal(0);
  protected readonly playing = signal(false);
  /** How many lines of the current file have typed out. */
  protected readonly typed = signal(0);
  /** The light's position in the drawing. */
  protected readonly token = signal<Point>({ x: 0, y: 0 });
  /** True while the light rides the repair arc, so it moves in short hops. */
  protected readonly onArc = signal(false);

  protected readonly states = computed(() =>
    stopStates(this.workflow.stations, this.beat()),
  );

  protected readonly stops = computed(() => {
    const theme = this.#colorMode.mode() === 'dark' ? 'night' : 'day';
    const states = this.states();
    const here = this.#stationAt(this.beat());
    return this.workflow.stations.map((station, i) => {
      const pad = this.#pads[i];
      const anchor = this.#icons.anchor(station.icon);
      const top = pad.y - (anchor.cy - anchor.bbox.t) * ICON;
      const labelY = top - 12;
      return {
        ...station,
        state: states[i],
        current: station.id === here,
        jumpLabel: `Jump to ${station.label}`,
        pad,
        src: this.#icons.url(station.icon, station.color, theme),
        iconX: pad.x - anchor.cx * ICON,
        iconY: pad.y - anchor.cy * ICON,
        labelY,
        // The whole stop answers a click: label, icon and pad.
        hit: {
          x: pad.x - HIT_W / 2,
          y: labelY - 20,
          width: HIT_W,
          height: pad.y + 24 - (labelY - 20),
        },
      };
    });
  });

  /** Path segments between stops, solid once the light has passed. */
  protected readonly segments = computed(() => {
    const states = this.states();
    return this.#pads.slice(1).map((to, i) => ({
      d: wave(this.#pads[i], to),
      done: states[i + 1] !== 'queued' || this.beat() >= FINISHED,
    }));
  });

  protected readonly arc = computed(() => {
    const from = this.#arcEnds.from;
    const to = this.#arcEnds.to;
    return `M ${from.x} ${from.y} Q ${(from.x + to.x) / 2} ${ARC_TOP - 40} ${to.x} ${to.y}`;
  });
  protected readonly arcLabel = computed(() => ({
    x: (this.#arcEnds.from.x + this.#arcEnds.to.x) / 2,
    y: ARC_TOP - 6,
  }));
  /** The repair arc lights up while the review asks for changes and during the fix. */
  protected readonly repairing = computed(() => {
    const beat = BEATS[this.beat()];
    return (
      beat?.kind === 'repair' ||
      (beat?.kind === 'failed' && beat.station === 'review')
    );
  });

  protected readonly current = computed(() => {
    const b = this.beat();
    if (b >= FINISHED) {
      return null;
    }
    const beat = BEATS[b];
    const station = this.workflow.stations.find((s) => s.id === beat.station);
    if (!station) {
      return null;
    }
    const caption =
      beat.kind === 'failed' && station.failCaption
        ? station.failCaption
        : beat.kind === 'repair'
          ? 'Fix what the review found, and run the tests again.'
          : station.caption;
    return { station, beat, caption };
  });

  protected readonly caption = computed(() => {
    const now = this.current();
    return now
      ? `${now.station.label}: ${now.caption}`
      : 'Shipped: the pull request merged on green CI, and a tagged release deploys it.';
  });

  protected readonly lines = computed(() => {
    const now = this.current();
    return now ? now.station.artifact.lines.slice(0, this.typed()) : [];
  });

  protected readonly fileUrl = computed(() => {
    const now = this.current();
    return now ? this.workflow.repoUrl + now.station.artifact.file : null;
  });

  protected readonly tools = computed(() => {
    const states = this.states();
    return this.workflow.tools.map((tool, i) => ({
      ...tool,
      number: String(i + 1).padStart(2, '0'),
      state: toolState(tool, this.workflow.stations, states),
    }));
  });

  protected readonly summary = computed(
    () =>
      'The dev workflow as a pipeline: ' +
      this.workflow.stations.map((s) => s.label).join(', then ') +
      '. A review that asks for changes sends the work back to Build.',
  );

  private readonly _stage = viewChild<ElementRef<HTMLElement>>('stage');
  readonly #icons = inject(MetroIconRegistry);
  readonly #colorMode = inject(ColorModeService);
  readonly #pads: readonly Point[] = this.workflow.stations.map((_, i, all) => ({
    x: 70 + (i * (VIEW_W - 140)) / Math.max(1, all.length - 1),
    y: PAD_Y[i % PAD_Y.length],
  }));
  readonly #arcEnds = this.#findArcEnds();
  /** Typing and advance timers for the current beat. */
  #timers: ReturnType<typeof setTimeout>[] = [];
  /** Hops along the repair arc, kept apart so a new beat does not cancel them. */
  #arcTimers: ReturnType<typeof setTimeout>[] = [];
  #reducedMotion = true;

  constructor() {
    this.#enter(0, false);
    afterNextRender(() => {
      this.#reducedMotion = prefersReducedMotion();
      if (this.#reducedMotion) {
        this.typed.set(Number.MAX_SAFE_INTEGER);
      } else {
        this.play();
      }
    });
    // On a narrow screen the floor scrolls sideways; keep the light in view.
    effect(() => {
      const stage = this._stage()?.nativeElement;
      const x = this.#padFor(this.beat()).x;
      if (stage && stage.scrollWidth > stage.clientWidth) {
        stage.scrollTo({
          left: (x / VIEW_W) * stage.scrollWidth - stage.clientWidth / 2,
          behavior: this.#reducedMotion ? 'auto' : 'smooth',
        });
      }
    });
    inject(DestroyRef).onDestroy(() => {
      this.#clear();
      this.#clearArc();
    });
  }

  public play(): void {
    this.playing.set(true);
    if (this.beat() >= FINISHED) {
      this.#enter(0, false);
    }
    this.typed.set(0);
    this.#schedule();
  }

  public pause(): void {
    this.playing.set(false);
    this.#clear();
    this.#clearArc();
    this.token.set(this.#padFor(this.beat()));
    this.typed.set(Number.MAX_SAFE_INTEGER);
  }

  public toggle(): void {
    if (this.playing()) {
      this.pause();
    } else {
      this.play();
    }
  }

  public next(): void {
    this.pause();
    this.#enter(Math.min(FINISHED, this.beat() + 1), true);
  }

  public back(): void {
    this.pause();
    this.#enter(Math.max(0, this.beat() - 1), false);
  }

  /**
   * Jumps the light straight to a stop, forward or back, and pauses there so
   * the reviewer can read it. A stop the story visits twice (Build, Review)
   * opens on its first visit, unless the light is already there.
   */
  public jumpTo(stationId: string): void {
    const beat = beatFor(stationId, this.beat());
    if (beat < 0) {
      return;
    }
    this.pause();
    this.#enter(beat, false);
  }

  public replay(): void {
    this.pause();
    this.#enter(0, false);
    this.play();
  }

  /** Moves the light to a beat. A repair beat rides the arc when animated. */
  #enter(beat: number, animate: boolean): void {
    const repair = BEATS[beat]?.kind === 'repair';
    this.#clearArc();
    this.beat.set(beat);
    this.typed.set(this.playing() ? 0 : Number.MAX_SAFE_INTEGER);
    const target = this.#padFor(beat);
    if (repair && animate && !this.#reducedMotion) {
      this.#rideArc(target);
    } else {
      this.onArc.set(false);
      this.token.set(target);
    }
  }

  #schedule(): void {
    this.#clear();
    const lines = this.current()?.station.artifact.lines.length ?? 0;
    for (let i = 1; i <= lines; i++) {
      this.#timers.push(setTimeout(() => this.typed.set(i), 350 + i * TYPE_MS));
    }
    const hold = this.beat() >= FINISHED ? FINISHED_MS : BEAT_MS;
    this.#timers.push(
      setTimeout(() => {
        const nextBeat = this.beat() >= FINISHED ? 0 : this.beat() + 1;
        this.#enter(nextBeat, true);
        this.#schedule();
      }, hold),
    );
  }

  #rideArc(target: Point): void {
    const from = this.#arcEnds.from;
    const to = this.#arcEnds.to;
    const control = { x: (from.x + to.x) / 2, y: ARC_TOP - 40 };
    const points: Point[] = [from];
    for (let i = 1; i <= 12; i++) {
      const t = i / 12;
      points.push({
        x: (1 - t) ** 2 * from.x + 2 * (1 - t) * t * control.x + t ** 2 * to.x,
        y: (1 - t) ** 2 * from.y + 2 * (1 - t) * t * control.y + t ** 2 * to.y,
      });
    }
    points.push(target);
    this.onArc.set(true);
    points.forEach((p, i) =>
      this.#arcTimers.push(setTimeout(() => this.token.set(p), i * ARC_STEP_MS)),
    );
    this.#arcTimers.push(
      setTimeout(() => this.onArc.set(false), points.length * ARC_STEP_MS),
    );
  }

  #stationAt(beat: number): string | null {
    return beat >= FINISHED ? null : BEATS[beat].station;
  }

  #padFor(beat: number): Point {
    const id = beat >= FINISHED ? BEATS[BEATS.length - 1].station : BEATS[beat].station;
    const i = this.workflow.stations.findIndex((s) => s.id === id);
    return this.#pads[Math.max(0, i)];
  }

  /** The repair arc runs from above the Review label back to above the Build label. */
  #findArcEnds(): { from: Point; to: Point } {
    const at = (id: string): Point => {
      const i = Math.max(0, this.workflow.stations.findIndex((s) => s.id === id));
      const anchor = this.#icons.anchor(this.workflow.stations[i]?.icon);
      const top = this.#pads[i].y - (anchor.cy - anchor.bbox.t) * ICON;
      return { x: this.#pads[i].x, y: top - 36 };
    };
    return { from: at('review'), to: at('build') };
  }

  #clear(): void {
    this.#timers.forEach((t) => clearTimeout(t));
    this.#timers = [];
  }

  #clearArc(): void {
    this.#arcTimers.forEach((t) => clearTimeout(t));
    this.#arcTimers = [];
    this.onArc.set(false);
  }
}

/** A gentle S curve between two stops, like a cable on the floor. */
function wave(a: Point, b: Point): string {
  const mid = (a.x + b.x) / 2;
  return `M ${a.x} ${a.y} C ${mid} ${a.y + 18} ${mid} ${b.y - 18} ${b.x} ${b.y}`;
}

/** Without a way to ask, assume reduced motion: the safe choice. */
function prefersReducedMotion(): boolean {
  return (
    typeof matchMedia !== 'function' ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}
