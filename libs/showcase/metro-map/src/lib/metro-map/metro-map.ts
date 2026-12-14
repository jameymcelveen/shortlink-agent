import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { MetroIconRegistry } from '../icon-registry';
import { MetroLegendComponent } from '../metro-legend/metro-legend';
import { iconBox } from '../icons';
import { labelsCrowded, placeLabels } from '../labels';
import { MetroMap, MetroTheme } from '../metro-map.model';
import { buildView, LineView, TILE_SHARE } from '../metro-view';

/** True isometric tilt: the plane leans back by atan(sqrt(2)). */
const TILT_DEG = 54.736;
const ICON_PX = 56;
const PULSE_GAP_MS = 650;
const TOP_PAD = 70;
const BOTTOM_PAD = 50;

let nextId = 0;

/**
 * An isometric metro map drawn from a JSON map file. Stations sit on
 * raised tiles, lines run between them, and sparks travel the lines.
 * A station pulses when a spark arrives.
 *
 * The 3D plane is tilted with CSS. Icons and labels are not tilted: they
 * sit in flat layers, placed at each station marker's screen position.
 */
@Component({
  selector: 'sla-metro-map',
  imports: [MetroLegendComponent],
  templateUrl: './metro-map.html',
  styleUrl: './metro-map.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MetroMapComponent {
  /** The map to draw. */
  public readonly map = input.required<MetroMap>();
  /** Night glow or day. Falls back to the map's own theme, then night. */
  public readonly theme = input<MetroTheme | undefined>(undefined);

  protected readonly uid = `mm${nextId++}`;
  protected readonly tileShare = TILE_SHARE;
  protected readonly look = computed<MetroTheme>(
    () => this.theme() ?? this.map().theme ?? 'night',
  );
  protected readonly view = computed(() => buildView(this.map(), this.uid));
  protected readonly altText = computed(() => {
    const map = this.map();
    const lines = map.lines.map((l) => l.name).join(', ');
    const description = map.description ? ` ${map.description}` : '';
    return `${map.title}.${description} Lines: ${lines}. The stops on each line are listed after the map.`;
  });
  /** Icon PNG URLs by station id, for the current look. Icons that failed to load are left out. */
  protected readonly icons = computed<Readonly<Record<string, string>>>(() => {
    const look = this.look();
    const failed = this.#failed();
    const result: Record<string, string> = {};
    for (const s of this.view().stations) {
      const url = s.icon ? this.#registry.url(s.icon, s.color, look) : null;
      if (url && !failed.has(url)) {
        result[s.id] = url;
      }
    }
    return result;
  });
  protected readonly playing = signal(!prefersReducedMotion());
  /** True when the labels would overlap: they hide and show one at a time. */
  protected readonly crowded = signal(false);
  /** The station whose label shows while the map is crowded. */
  protected readonly shown = signal<string | null>(null);

  readonly #registry = inject(MetroIconRegistry);
  readonly #failed = signal<ReadonlySet<string>>(new Set());
  private readonly _stage = viewChild.required<ElementRef<HTMLElement>>('stage');
  private readonly _plane = viewChild.required<ElementRef<HTMLElement>>('plane');
  private readonly _svg = viewChild.required<ElementRef<SVGSVGElement>>('svg');
  private readonly _markers = viewChildren<ElementRef<HTMLElement>>('marker');
  private readonly _rings = viewChildren<ElementRef<HTMLElement>>('ring');
  private readonly _pins = viewChildren<ElementRef<HTMLElement>>('pin');
  private readonly _bursts = viewChildren<ElementRef<HTMLElement>>('burst');
  private readonly _labels = viewChildren<ElementRef<HTMLElement>>('label');
  readonly #lastPulse = new Map<string, number>();

  public constructor() {
    effect(() => {
      const svg = this._svg().nativeElement;
      if (typeof svg.pauseAnimations !== 'function') {
        return;
      }
      if (this.playing()) {
        svg.unpauseAnimations();
      } else {
        svg.pauseAnimations();
      }
    });

    afterRenderEffect(() => {
      this.view();
      this.icons();
      this.#layout();
    });

    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      // Layout sets the stage height, so react to width changes only, and
      // wait a frame so the observer never loops on its own change.
      let lastWidth = -1;
      let layoutFrame = 0;
      const observer =
        typeof ResizeObserver === 'function'
          ? new ResizeObserver(([entry]) => {
              const width = entry?.contentRect.width ?? 0;
              if (width !== lastWidth) {
                lastWidth = width;
                cancelAnimationFrame(layoutFrame);
                layoutFrame = requestAnimationFrame(() => this.#layout());
              }
            })
          : null;
      observer?.observe(this._stage().nativeElement);
      // Label widths change when the web fonts arrive, so place them again.
      void document.fonts?.ready.then(() => this.#layout());
      let frame = 0;
      const step = (): void => {
        this.#tick();
        frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
      destroyRef.onDestroy(() => {
        observer?.disconnect();
        cancelAnimationFrame(frame);
        cancelAnimationFrame(layoutFrame);
      });
    });
  }

  /** A missing PNG is not an error: the station shows without art. */
  protected iconFailed(url: string): void {
    this.#failed.update((set) => new Set(set).add(url));
  }

  /** Shows a station's label on hover while the map is crowded. */
  protected showLabel(id: string | null): void {
    this.shown.set(id);
  }

  /** A tap shows a station's label, and a second tap hides it. */
  protected tapLabel(id: string): void {
    this.shown.update((current) => (current === id ? null : id));
  }

  protected togglePlay(): void {
    this.playing.update((on) => !on);
  }

  protected stopNames(line: LineView): string {
    const labels = new Map(this.map().stations.map((s) => [s.id, s.label]));
    const names = line.stops.map((s) => labels.get(s.station) ?? s.station);
    const target = line.line.route[line.line.route.length - 1];
    if (line.block && typeof target === 'string') {
      names.push(`stopped before ${labels.get(target) ?? target}`);
    }
    return names.join(', ');
  }

  /** Fits the plane to the stage, then places icons, bursts and labels. */
  #layout(): void {
    const stage = this._stage().nativeElement;
    const width = stage.clientWidth;
    if (!width) {
      return;
    }
    const view = this.view();
    const cos = Math.cos((TILT_DEG * Math.PI) / 180);
    const span = (view.width + view.height) / Math.SQRT2;
    const scale = Math.min(1.1, (width - 24) / (span + 60));
    const projected = span * cos * scale;
    stage.style.height = `${projected + TOP_PAD + BOTTOM_PAD}px`;
    this._plane().nativeElement.style.transform =
      `translate(-50%, ${TOP_PAD + projected / 2 - view.height / 2}px) ` +
      `scale(${scale}) rotateX(${TILT_DEG}deg) rotateZ(45deg)`;

    const origin = stage.getBoundingClientRect();
    const size = Math.round(ICON_PX * Math.max(0.7, scale));
    const markers = this._markers();
    const pins = this._pins();
    const bursts = this._bursts();
    const labels = this._labels();
    const placed = view.stations.map((station, i) => {
      const r = markers[i].nativeElement.getBoundingClientRect();
      const x = r.left + r.width / 2 - origin.left;
      const y = r.top + r.height / 2 - origin.top;
      const anchor = this.#registry.anchor(station.icon);
      const pin = pins[i].nativeElement.style;
      pin.width = pin.height = `${size}px`;
      pin.transform = `translate(${x - size * anchor.cx}px, ${y - size * anchor.cy}px)`;
      pin.zIndex = String(Math.round(y) + 1);
      const bw = view.cell * 0.83 * scale;
      const bh = bw * cos;
      Object.assign(bursts[i].nativeElement.style, {
        width: `${bw}px`,
        height: `${bh}px`,
        zIndex: String(Math.round(y)),
        transform: `translate(${x - bw / 2}px, ${y - bh / 2}px)`,
      });
      const hasIcon = !!this.icons()[station.id];
      const icon = hasIcon
        ? iconBox(x, y, size, anchor)
        : { l: x - size * 0.4, r: x + size * 0.4, t: y - size * 0.25, b: y + size * 0.25 };
      return { station, x, y, icon, el: labels[i].nativeElement };
    });

    const spots = placeLabels(
      placed.map((p) => ({
        id: p.station.id,
        x: p.x,
        y: p.y,
        size,
        icon: p.icon,
        width: p.el.offsetWidth,
        height: p.el.offsetHeight,
      })),
      placed.map((p) => p.icon),
      { width, height: stage.clientHeight },
    );
    this.crowded.set(labelsCrowded(spots, placed.map((p) => p.icon)));
    for (const p of placed) {
      const spot = spots.get(p.station.id);
      if (spot) {
        p.el.style.transform = `translate(${spot.l}px, ${spot.t}px)`;
      }
    }
  }

  /** Each frame, finds sparks that passed a stop and pulses that stop. */
  #tick(): void {
    const svg = this._svg().nativeElement;
    if (!this.playing() || typeof svg.getCurrentTime !== 'function') {
      return;
    }
    const now = svg.getCurrentTime();
    for (const line of this.view().lines) {
      for (const spark of line.sparks) {
        const phase = (((now - spark.begin) % spark.dur) + spark.dur) % spark.dur / spark.dur;
        const prev = spark.last;
        spark.last = phase;
        if (prev < 0 || phase === prev) {
          continue;
        }
        const wrapped = phase < prev;
        for (const stop of line.stops) {
          const passed = wrapped
            ? stop.fraction > prev || stop.fraction <= phase
            : stop.fraction > prev && stop.fraction <= phase;
          if (passed) {
            this.#pulse(stop.station, line.line.color);
          }
        }
      }
    }
  }

  #pulse(stationId: string, color: string): void {
    const now = performance.now();
    if (now - (this.#lastPulse.get(stationId) ?? 0) < PULSE_GAP_MS) {
      return;
    }
    this.#lastPulse.set(stationId, now);
    const index = this.view().stations.findIndex((s) => s.id === stationId);
    const ring = this._rings()[index]?.nativeElement;
    const burst = this._bursts()[index]?.nativeElement;
    if (!ring || !burst) {
      return;
    }
    ring.style.setProperty('--pc', color);
    burst.style.setProperty('--pc', color);
    ring.classList.remove('mm-pulse');
    burst.classList.remove('is-bursting');
    void burst.offsetWidth; // Restart the CSS animations.
    ring.classList.add('mm-pulse');
    burst.classList.add('is-bursting');
  }
}

function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}
