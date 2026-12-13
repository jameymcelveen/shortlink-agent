import {
  computed,
  EnvironmentProviders,
  DestroyRef,
  DOCUMENT,
  inject,
  Injectable,
  provideAppInitializer,
  signal,
} from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { stopForUrl, TOUR_STOPS } from './tour-stops';

const SEEN_KEY = 'sla-tour-seen';
const INTRO_KEY = 'sla-tour-intro-dismissed';

/**
 * The guided tour's state: which stops this browser has seen, whether the
 * panel is open, and whether the first-visit note was dismissed. Seen stops
 * and the note are kept in localStorage, so the checklist survives a reload
 * and a second sitting. Opening a stop's route checks it off, on any page,
 * the slides included, so this starts with the app.
 */
@Injectable({ providedIn: 'root' })
export class TourService {
  readonly #window = inject(DOCUMENT).defaultView;
  readonly #seen = signal<ReadonlySet<string>>(this.#load());
  readonly #open = signal(false);
  readonly #introDismissed = signal(this.#read(INTRO_KEY) === 'true');

  public readonly stops = TOUR_STOPS;
  public readonly seen = this.#seen.asReadonly();
  public readonly isOpen = this.#open.asReadonly();
  public readonly seenCount = computed(
    () => this.stops.filter((stop) => this.#seen().has(stop.id)).length,
  );
  public readonly isDone = computed(
    () => this.seenCount() === this.stops.length,
  );
  /** The first stop not seen yet: the waterfall's active step. */
  public readonly nextIndex = computed(() => {
    const index = this.stops.findIndex((stop) => !this.#seen().has(stop.id));
    return index === -1 ? this.stops.length : index;
  });
  /** Show the first-visit note until it is dismissed or the tour opens. */
  public readonly showIntro = computed(() => !this.#introDismissed());

  constructor() {
    const router = inject(Router);
    const sub = router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe((event) => this.visit(event.urlAfterRedirects));
    inject(DestroyRef).onDestroy(() => sub.unsubscribe());
  }

  /** Checks off the stop for a URL, if the URL is a stop. */
  public visit(url: string): void {
    const stop = stopForUrl(url);
    if (stop) {
      this.markSeen(stop.id);
    }
  }

  public markSeen(id: string): void {
    if (this.#seen().has(id) || !this.stops.some((s) => s.id === id)) {
      return;
    }
    this.#seen.update((seen) => new Set([...seen, id]));
    this.#save();
  }

  public reset(): void {
    this.#seen.set(new Set());
    this.#save();
  }

  public open(): void {
    this.#open.set(true);
    this.dismissIntro();
  }

  public close(): void {
    this.#open.set(false);
  }

  public toggle(): void {
    if (this.#open()) {
      this.close();
    } else {
      this.open();
    }
  }

  public dismissIntro(): void {
    this.#introDismissed.set(true);
    this.#write(INTRO_KEY, 'true');
  }

  #load(): ReadonlySet<string> {
    try {
      const ids: unknown = JSON.parse(this.#read(SEEN_KEY) ?? '[]');
      return new Set(
        Array.isArray(ids)
          ? ids.filter((id): id is string => typeof id === 'string')
          : [],
      );
    } catch {
      return new Set();
    }
  }

  #save(): void {
    this.#write(SEEN_KEY, JSON.stringify([...this.#seen()]));
  }

  #read(key: string): string | null {
    try {
      return this.#window?.localStorage.getItem(key) ?? null;
    } catch {
      return null;
    }
  }

  #write(key: string, value: string): void {
    try {
      this.#window?.localStorage.setItem(key, value);
    } catch {
      // Storage can be blocked. The tour still works for this visit.
    }
  }
}

/**
 * Starts the tour with the app, so the first page a visitor lands on, and
 * the slides outside the shell, are checked off too.
 */
export function provideGuidedTour(): EnvironmentProviders {
  return provideAppInitializer(() => {
    inject(TourService);
  });
}
