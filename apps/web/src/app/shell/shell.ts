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
import { BuiltWith } from '../xray/built-with';
import { XrayService } from '../xray/xray';
import { XrayOverlay } from '../xray/xray-overlay';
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
 * note under the header points to it, and to the X-ray button beside it,
 * until the visitor dismisses it. The X-ray button outlines the components
 * on the page and opens a Built with panel that counts them. Only one panel
 * is open at a time, and on wider screens it pushes the page over rather
 * than covering it.
 */
@Component({
  selector: 'sla-shell',
  imports: [
    BuiltWith,
    ColorModeToggle,
    GuidedTour,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    SidePanel,
    SkyAlertModule,
    SkyPageModule,
    XrayOverlay,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
  host: {
    '[class.sla-has-panel]': 'tour.isOpen() || xray.isOpen()',
  },
})
export class Shell {
  readonly #router = inject(Router);

  protected readonly pages = SHOWCASE_PAGES;
  protected readonly sourceUrl = SOURCE_URL;
  protected readonly tour = inject(TourService);
  protected readonly xray = inject(XrayService);

  private readonly tourToggle =
    viewChild.required<ElementRef<HTMLButtonElement>>('tourToggle');
  private readonly xrayToggle =
    viewChild.required<ElementRef<HTMLButtonElement>>('xrayToggle');

  protected readonly tourLabel = computed(
    () =>
      `Guided tour, ${this.tour.seenCount()} of ${this.tour.stops.length} stops seen`,
  );

  /** How much of the tour is seen, out of 100, for the ring on its button. */
  protected readonly tourPercent = computed(() =>
    Math.round((100 * this.tour.seenCount()) / this.tour.stops.length),
  );

  protected openTour(): void {
    this.xray.close();
    this.tour.open();
  }

  protected toggleTour(): void {
    this.xray.close();
    this.tour.toggle();
  }

  /** Close the tour and put focus back on the button that opened it. */
  protected closeTour(): void {
    this.tour.close();
    this.tourToggle().nativeElement.focus();
  }

  protected toggleXray(): void {
    this.tour.close();
    this.xray.toggle();
  }

  /** Turn the X-ray off and put focus back on its button. */
  protected closeXray(): void {
    this.xray.close();
    this.xrayToggle().nativeElement.focus();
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
