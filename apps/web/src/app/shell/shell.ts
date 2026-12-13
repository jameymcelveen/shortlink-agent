import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SkyPageModule } from '@skyux/pages';
import { SHOWCASE_PAGES } from '../pages/showcase-pages';
import { ColorModeToggle } from './color-mode-toggle';

/**
 * The app shell, laid out like the approved Home sketch: a single header bar
 * with the brand, one link per showcase page, the color mode button and
 * Present slides. Each page has its own URL and is lazy loaded into the
 * outlet. Moving between pages is site navigation, so the links are a nav
 * landmark with aria-current, not a tab list.
 */
@Component({
  selector: 'sla-shell',
  imports: [
    ColorModeToggle,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    SkyPageModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  protected readonly pages = SHOWCASE_PAGES;
}
