import {
  computed,
  DestroyRef,
  DOCUMENT,
  inject,
  Injectable,
  signal,
} from '@angular/core';
import {
  XRAY_ENTRIES,
  XRAY_IGNORE_ATTR,
  XRAY_PINNED_ATTR,
  XrayEntry,
} from './xray-catalog';

/** One component found on the page. */
export interface XrayFinding {
  readonly entry: XrayEntry;
  readonly element: Element;
}

/**
 * An outline to draw, in page coordinates, or in window coordinates when
 * it is pinned (inside a part of the page that does not scroll).
 */
export interface XrayBox {
  readonly key: string;
  readonly entry: XrayEntry;
  readonly pinned: boolean;
  readonly top: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
}

/** How many of one kind of component the page shows. */
export interface XrayCount {
  readonly entry: XrayEntry;
  readonly count: number;
}

/**
 * Finds every component in the catalog under a root, in page order, leaving
 * out anything inside an element marked with data-xray-ignore.
 */
export function scanPage(
  root: ParentNode,
  entries: readonly XrayEntry[] = XRAY_ENTRIES,
): XrayFinding[] {
  const findings: XrayFinding[] = [];
  for (const entry of entries) {
    for (const element of root.querySelectorAll(entry.selector)) {
      if (!element.closest(`[${XRAY_IGNORE_ATTR}]`)) {
        findings.push({ entry, element });
      }
    }
  }
  return findings;
}

/** Counts findings by kind, SKY UX first, then most used first. */
export function countFindings(
  findings: readonly XrayFinding[],
): XrayCount[] {
  const counts = new Map<XrayEntry, number>();
  for (const { entry } of findings) {
    counts.set(entry, (counts.get(entry) ?? 0) + 1);
  }
  return [...counts]
    .map(([entry, count]) => ({ entry, count }))
    .sort(
      (a, b) =>
        Number(a.entry.kind === 'custom') - Number(b.entry.kind === 'custom') ||
        b.count - a.count ||
        a.entry.name.localeCompare(b.entry.name),
    );
}

/**
 * The X-ray view: while it is on, it watches the page and keeps a list of
 * the SKY UX components and custom pieces on screen, so the overlay can
 * outline them and the Built with panel can count them. It looks again when
 * the page resizes or changes, or something inside it scrolls, at most once
 * a frame.
 */
@Injectable({ providedIn: 'root' })
export class XrayService {
  readonly #document = inject(DOCUMENT);
  readonly #window = this.#document.defaultView;
  readonly #open = signal(false);
  readonly #findings = signal<readonly XrayFinding[]>([]);
  readonly #boxes = signal<readonly XrayBox[]>([]);
  #stop: (() => void) | undefined;
  #frame = 0;

  public readonly isOpen = this.#open.asReadonly();
  public readonly boxes = this.#boxes.asReadonly();
  /** Outlines that scroll with the page. */
  public readonly pageBoxes = computed(() =>
    this.#boxes().filter((box) => !box.pinned),
  );
  /** Outlines pinned to the window, such as those in the sticky header. */
  public readonly pinnedBoxes = computed(() =>
    this.#boxes().filter((box) => box.pinned),
  );
  public readonly counts = computed(() => countFindings(this.#findings()));
  public readonly skyTotal = computed(() =>
    this.counts()
      .filter((row) => row.entry.kind === 'sky')
      .reduce((sum, row) => sum + row.count, 0),
  );
  public readonly customTotal = computed(() =>
    this.counts()
      .filter((row) => row.entry.kind === 'custom')
      .reduce((sum, row) => sum + row.count, 0),
  );
  /** The share of components on the page that are SKY UX, out of 100. */
  public readonly coverage = computed(() => {
    const total = this.skyTotal() + this.customTotal();
    return total === 0 ? 0 : Math.round((100 * this.skyTotal()) / total);
  });
  /** The SKY UX packages the page uses, in name order. */
  public readonly packages = computed(() =>
    [
      ...new Set(
        this.counts()
          .map((row) => row.entry.packageName)
          .filter((name): name is string => !!name),
      ),
    ].sort(),
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => this.close());
  }

  public open(): void {
    if (this.#open()) {
      return;
    }
    this.#open.set(true);
    this.#watch();
    this.refresh();
  }

  public close(): void {
    this.#open.set(false);
    this.#stop?.();
    this.#stop = undefined;
    this.#findings.set([]);
    this.#boxes.set([]);
  }

  public toggle(): void {
    if (this.#open()) {
      this.close();
    } else {
      this.open();
    }
  }

  /** Looks at the page again now. */
  public refresh(): void {
    if (!this.#open()) {
      return;
    }
    const findings = scanPage(this.#document).filter(({ element }) =>
      this.#isShown(element),
    );
    if (!sameFindings(findings, this.#findings())) {
      this.#findings.set(findings);
    }
    const boxes = this.#boxesFor(findings);
    if (!sameBoxes(boxes, this.#boxes())) {
      this.#boxes.set(boxes);
    }
  }

  #schedule = (): void => {
    const win = this.#window;
    if (!win || this.#frame) {
      return;
    }
    this.#frame = win.requestAnimationFrame(() => {
      this.#frame = 0;
      this.refresh();
    });
  };

  #watch(): void {
    const win = this.#window;
    if (!win) {
      return;
    }
    const options = { capture: true, passive: true };
    win.addEventListener('scroll', this.#schedule, options);
    win.addEventListener('resize', this.#schedule, options);
    const observer = new MutationObserver(this.#schedule);
    observer.observe(this.#document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'hidden'],
    });
    // Animations move things without changing the DOM, so look once a
    // second as well.
    const timer = win.setInterval(this.#schedule, 1000);
    this.#stop = () => {
      win.removeEventListener('scroll', this.#schedule, options);
      win.removeEventListener('resize', this.#schedule, options);
      observer.disconnect();
      win.clearInterval(timer);
      if (this.#frame) {
        win.cancelAnimationFrame(this.#frame);
        this.#frame = 0;
      }
    };
  }

  /** True if the element takes up room on the page. */
  #isShown(element: Element): boolean {
    const style = this.#window?.getComputedStyle(element);
    if (style?.visibility === 'hidden' || style?.display === 'none') {
      return false;
    }
    // jsdom has no layout, so every size is zero there. Count elements
    // anyway, so tests can see what the page holds.
    const rect = element.getBoundingClientRect();
    return rect.width > 0 || rect.height > 0 || !hasLayout(this.#window);
  }

  /**
   * Outlines in page coordinates, so the browser moves them with the page
   * as it scrolls, with no lag. Outlines inside a pinned part, such as the
   * sticky header, use window coordinates and stay put. Only a resize or a
   * change on the page needs a new look.
   */
  #boxesFor(findings: readonly XrayFinding[]): XrayBox[] {
    const scrollX = this.#window?.scrollX ?? 0;
    const scrollY = this.#window?.scrollY ?? 0;
    const ids = new Map<string, number>();
    const boxes: XrayBox[] = [];
    for (const { entry, element } of findings) {
      const n = (ids.get(entry.id) ?? 0) + 1;
      ids.set(entry.id, n);
      if (entry.outline === false) {
        continue;
      }
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) {
        continue;
      }
      const pinned = !!element.closest(`[${XRAY_PINNED_ATTR}]`);
      boxes.push({
        key: `${entry.id}-${n}`,
        entry,
        pinned,
        top: Math.round(rect.top + (pinned ? 0 : scrollY)),
        left: Math.round(rect.left + (pinned ? 0 : scrollX)),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      });
    }
    return boxes;
  }
}

function hasLayout(win: Window | null): boolean {
  return !!win && !/jsdom/i.test(win.navigator.userAgent);
}

function sameFindings(
  a: readonly XrayFinding[],
  b: readonly XrayFinding[],
): boolean {
  return (
    a.length === b.length &&
    a.every((f, i) => f.element === b[i].element && f.entry === b[i].entry)
  );
}

function sameBoxes(a: readonly XrayBox[], b: readonly XrayBox[]): boolean {
  return (
    a.length === b.length &&
    a.every(
      (box, i) =>
        box.key === b[i].key &&
        box.pinned === b[i].pinned &&
        box.top === b[i].top &&
        box.left === b[i].left &&
        box.width === b[i].width &&
        box.height === b[i].height,
    )
  );
}
