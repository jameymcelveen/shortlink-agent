import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import { iconPngName } from '@shortlink-agent/metro-map';
import { ColorModeService } from '../../shell/color-mode';
import { PAGE_ART, PageArtName } from './page-art';

/**
 * A small isometric illustration for the corner of a box. It is decoration
 * only, hidden from screen readers, and swaps to its night colors in dark
 * mode. The PNGs are rendered ahead of time from page-art.ts.
 */
@Component({
  selector: 'sla-iso-art',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', class: 'sla-iso-art' },
  template: `<img [src]="src()" alt="" width="104" height="104" decoding="async" />`,
  styles: `
    :host {
      float: right;
      width: 104px;
      height: 104px;
      margin: -64px -8px 0 12px;
      shape-outside: circle(40% at 50% 45%);
      pointer-events: none;
    }

    img {
      display: block;
      width: 100%;
      height: 100%;
    }

    @media (max-width: 599px) {
      :host {
        width: 80px;
        height: 80px;
        margin: -56px -8px 0 8px;
      }
    }
  `,
})
export class IsoArt {
  readonly #colorMode = inject(ColorModeService);

  /** Which entry of PAGE_ART to show. */
  public readonly name = input.required<PageArtName>();

  protected readonly src = computed(() => {
    const art = PAGE_ART[this.name()];
    const theme = this.#colorMode.mode() === 'dark' ? 'night' : 'day';
    return `page-art/${iconPngName(art.icon, art.color, theme)}`;
  });
}
