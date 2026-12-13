import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { filter, map } from 'rxjs';
import { SkyAlertModule } from '@skyux/indicators';
import { SkyPageModule } from '@skyux/pages';
import {
  HOME_PATH,
  SHOWCASE_PAGES,
  SOURCE_URL,
} from '../pages/showcase-pages';
import { GuidedTour } from '../tour/guided-tour';
import { TourService } from '../tour/tour';
import { ColorModeToggle } from './color-mode-toggle';
import { SidePanel } from './side-panel';

/**
 * The app shell, laid out like the approved Home sketch: a single header bar
 * with the brand, one link per showcase page, the color mode button and
 * Present slides. Each page has its own URL and is lazy loaded into the
 * outlet. Moving between pages is site navigation, so the links are a nav
 * landmark with aria-current, not a tab list. Every page but Home, which
 * has its own hero, opens with the sketch's heading: a colored kicker, a
 * large title and a one-line summary.
 *
 * The Guided tour button opens the tour in a side panel. On a first visit a
 * note under the header points to it until the visitor dismisses it.
 */
@Component({
  selector: 'sla-shell',
  imports: [
    ColorModeToggle,
    GuidedTour,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    SidePanel,
    SkyAlertModule,
    SkyPageModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  readonly #router = inject(Router);

  protected readonly pages = SHOWCASE_PAGES;
  protected readonly sourceUrl = SOURCE_URL;
  protected readonly tour = inject(TourService);

  private readonly tourToggle =
    viewChild.required<ElementRef<HTMLButtonElement>>('tourToggle');

  protected readonly tourLabel = computed(
    () =>
      `Guided tour, ${this.tour.seenCount()} of ${this.tour.stops.length} stops seen`,
  );

  /** How much of the tour is seen, out of 100, for the ring on its button. */
  protected readonly tourPercent = computed(() =>
    Math.round((100 * this.tour.seenCount()) / this.tour.stops.length),
  );

  /** Close the tour and put focus back on the button that opened it. */
  protected closeTour(): void {
    this.tour.close();
    this.tourToggle().nativeElement.focus();
  }

  readonly #url = toSignal(
    this.#router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.#router.url },
  );

  /** The page whose heading to show, or undefined on Home. */
  protected readonly heading = computed(() => {
    const top = this.#url().split(/[?#]/)[0].split('/')[1] ?? '';
    return top === HOME_PATH
      ? undefined
      : this.pages.find((page) => page.path === top);
  });
}
