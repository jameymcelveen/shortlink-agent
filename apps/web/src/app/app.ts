import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { SkyPageHeaderModule, SkyPageModule } from '@skyux/pages';
import { SkyTabsModule } from '@skyux/tabs';
import { filter, map } from 'rxjs';
import { SHOWCASE_PAGES } from './pages/showcase-pages';

/**
 * The app shell: a SKY UX page with one tab per showcase page.
 * The router owns the active tab, so every tab has its own URL and the
 * page inside it is lazy loaded. Only the active tab holds the outlet.
 */
@Component({
  selector: 'sla-root',
  imports: [RouterOutlet, SkyPageModule, SkyPageHeaderModule, SkyTabsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
})
export class App {
  readonly #router = inject(Router);

  protected readonly pages = SHOWCASE_PAGES;

  readonly #url = toSignal(
    this.#router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.#router.url },
  );

  protected readonly activeIndex = computed(() => {
    const path = this.#url().split(/[?#]/)[0].replace(/^\//, '');
    const index = this.pages.findIndex((page) => page.path === path);
    return index < 0 ? 0 : index;
  });

  protected onActiveChange(index: number | string): void {
    const page = this.pages[Number(index)];
    if (page && Number(index) !== this.activeIndex()) {
      void this.#router.navigate(['/', page.path]);
    }
  }
}
