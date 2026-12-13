import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ResolveEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { SkyPageHeaderModule, SkyPageModule } from '@skyux/pages';
import { SkyTabsModule } from '@skyux/tabs';
import { filter } from 'rxjs';
import { SHOWCASE_PAGES } from '../pages/showcase-pages';
import { ColorModeToggle } from './color-mode-toggle';

/**
 * The app shell: a SKY UX page with one tab per showcase page.
 * The router owns the active tab, so every tab has its own URL and the
 * page inside it is lazy loaded. Only the active tab holds the outlet.
 */
@Component({
  selector: 'sla-shell',
  imports: [
    ColorModeToggle,
    RouterLink,
    RouterOutlet,
    SkyPageModule,
    SkyPageHeaderModule,
    SkyTabsModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  readonly #router = inject(Router);

  protected readonly pages = SHOWCASE_PAGES;

  readonly #url = signal(this.#router.url);

  constructor() {
    const changes = inject(ChangeDetectorRef);
    // ResolveEnd comes just before the new page is activated. Moving the
    // outlet into the new tab right then, not after NavigationEnd, means the
    // page is created once in the right tab instead of twice.
    this.#router.events
      .pipe(
        filter((event) => event instanceof ResolveEnd),
        takeUntilDestroyed(),
      )
      .subscribe((event) => {
        this.#url.set(event.urlAfterRedirects);
        changes.detectChanges();
      });
  }

  protected readonly activeIndex = computed(() => {
    const top = this.#url().split(/[?#]/)[0].split('/')[1] ?? '';
    const index = this.pages.findIndex((page) => page.path === top);
    return index < 0 ? 0 : index;
  });

  protected onActiveChange(index: number | string): void {
    const page = this.pages[Number(index)];
    if (page && Number(index) !== this.activeIndex()) {
      void this.#router.navigate(['/', page.path]);
    }
  }
}
