import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DOCUMENT,
  effect,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MetroMapComponent, MetroTheme } from '@shortlink-agent/metro-map';
import { SkyIconModule } from '@skyux/icon';
import { map } from 'rxjs';
import { ColorModeService } from '../../shell/color-mode';
import { ColorModeToggle } from '../../shell/color-mode-toggle';
import { ARCHITECTURE_MAP } from '../architecture/architecture-page';
import {
  Slide,
  SlideArt,
  SLIDE_COLORS,
  SLIDES,
  slideArtSrc,
} from './slides.deck';

/** Keys that move through the deck. Anything else is left alone. */
const NEXT_KEYS = new Set(['ArrowRight', 'ArrowDown', 'PageDown', ' ']);
const PREVIOUS_KEYS = new Set(['ArrowLeft', 'ArrowUp', 'PageUp']);

/**
 * The full-screen presentation, outside the tab shell. The deck lives in
 * slides.deck.ts. Arrow keys, Page Up and Down, Space, Home and End move
 * through it, N shows speaker notes, Escape or Exit leaves, and the slide
 * number is kept in the address (?slide=3) so a reload or a shared link
 * lands on the same slide. Printing shows every slide, one per page, with
 * its notes.
 */
@Component({
  selector: 'sla-slides',
  imports: [RouterLink, MetroMapComponent, ColorModeToggle, SkyIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './slides.html',
  styleUrl: './slides.scss',
  host: {
    '(document:keydown)': 'onKey($event)',
  },
})
export class Slides {
  protected readonly slides = SLIDES;
  protected readonly map = ARCHITECTURE_MAP;
  protected readonly showNotes = signal(false);

  readonly #router = inject(Router);
  readonly #route = inject(ActivatedRoute);
  readonly #colorMode = inject(ColorModeService);
  readonly #document = inject(DOCUMENT);
  readonly #window = this.#document.defaultView;

  /**
   * Where Exit goes: the page the deck was opened from, or Home when the
   * deck was opened directly. Read while the deck's own navigation runs.
   */
  readonly #returnUrl = returnUrl(this.#router);

  /** The slide index, from 0, read from ?slide= (which counts from 1). */
  protected readonly index = toSignal(
    this.#route.queryParamMap.pipe(
      map((params) => clampSlide(Number(params.get('slide') ?? '1') - 1)),
    ),
    { initialValue: 0 },
  );

  protected readonly current = computed(() => this.slides[this.index()]);
  protected readonly isFirst = computed(() => this.index() === 0);
  protected readonly isLast = computed(
    () => this.index() === this.slides.length - 1,
  );
  protected readonly artTheme = computed<'day' | 'night'>(() =>
    this.#colorMode.mode() === 'dark' ? 'night' : 'day',
  );
  protected readonly mapTheme = computed<MetroTheme>(() => this.artTheme());
  protected readonly announcement = computed(
    () =>
      `Slide ${this.index() + 1} of ${this.slides.length}: ${this.current().title}`,
  );

  constructor() {
    // Keep the browser tab title in step with the slide.
    effect(() => {
      const doc = this.#window?.document;
      if (doc) {
        doc.title = `${this.current().title} | Slides | ShortLink Agent`;
      }
    });
  }

  protected artSrc(art: SlideArt): string {
    return slideArtSrc(art, this.artTheme());
  }

  /** The slide's accent: its own icon's color, or its first item's. */
  protected accent(slide: Slide): string {
    const items =
      slide.layout === 'steps'
        ? slide.steps
        : slide.layout === 'cards'
          ? slide.cards
          : [];
    const color =
      slide.art?.color ?? items.find((item) => item.art)?.art?.color ?? 'blue';
    return SLIDE_COLORS[color];
  }

  protected go(index: number): void {
    const target = clampSlide(index);
    if (target === this.index()) {
      return;
    }
    void this.#router.navigate([], {
      relativeTo: this.#route,
      queryParams: { slide: target + 1 },
      replaceUrl: true,
    });
  }

  protected next(): void {
    this.go(this.index() + 1);
  }

  protected previous(): void {
    this.go(this.index() - 1);
  }

  protected toggleNotes(): void {
    this.showNotes.update((shown) => !shown);
  }

  /** Leaves the deck, and full screen if the browser is in it. */
  protected exit(): void {
    if (this.#document.fullscreenElement) {
      void this.#document.exitFullscreen().catch(() => undefined);
    }
    void this.#router.navigateByUrl(this.#returnUrl);
  }

  protected print(): void {
    this.#window?.print();
  }

  protected onKey(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey || isTyping(event)) {
      return;
    }
    // Space and Enter on a button or link press it; let them.
    if (
      (event.key === ' ' || event.key === 'Enter') &&
      isControl(event.target)
    ) {
      return;
    }
    let handled = true;
    if (NEXT_KEYS.has(event.key)) {
      this.next();
    } else if (PREVIOUS_KEYS.has(event.key)) {
      this.previous();
    } else if (event.key === 'Home') {
      this.go(0);
    } else if (event.key === 'End') {
      this.go(this.slides.length - 1);
    } else if (event.key === 'n' || event.key === 'N') {
      this.toggleNotes();
    } else if (event.key === 'Escape') {
      this.exit();
    } else {
      handled = false;
    }
    if (handled) {
      event.preventDefault();
    }
  }
}

function returnUrl(router: Router): string {
  const from = router.currentNavigation()?.previousNavigation?.finalUrl;
  const url = from ? router.serializeUrl(from) : '';
  return url && !url.startsWith('/slides') ? url : '/home';
}

function clampSlide(index: number): number {
  if (!Number.isFinite(index)) {
    return 0;
  }
  return Math.min(Math.max(Math.trunc(index), 0), SLIDES.length - 1);
}

function isTyping(event: KeyboardEvent): boolean {
  const target = event.target as HTMLElement | null;
  return (
    !!target &&
    (target.isContentEditable ||
      ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  );
}

function isControl(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null;
  return !!element && ['BUTTON', 'A', 'SUMMARY'].includes(element.tagName);
}
