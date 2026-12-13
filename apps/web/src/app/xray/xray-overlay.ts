import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { XrayService } from './xray';

/**
 * Draws the X-ray view over the page: a colored outline around each
 * component on screen, with a small tag that names it. A SKY UX tag links
 * to that component's page in the SKY UX docs. Custom pieces are red, and
 * their tag says why they are custom. The outlines let clicks through, so
 * the page still works with the X-ray on. They are placed in page
 * coordinates, so they scroll with what they outline.
 */
@Component({
  selector: 'sla-xray-overlay',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'data-xray-ignore': '',
    'aria-hidden': 'true',
  },
  template: `
    @for (box of xray.boxes(); track box.key) {
      <div
        class="sla-xray-box"
        [class.sla-xray-box-custom]="box.entry.kind === 'custom'"
        [style.top.px]="box.top"
        [style.left.px]="box.left"
        [style.width.px]="box.width"
        [style.height.px]="box.height"
        [style.--sla-xray-color]="box.entry.color"
      >
        @if (box.entry.docsUrl) {
          <a
            class="sla-xray-tag"
            [class.sla-xray-tag-inside]="box.top < 20"
            [href]="box.entry.docsUrl"
            target="_blank"
            rel="noopener"
            tabindex="-1"
            [title]="box.entry.name + ' in the SKY UX docs'"
            >{{ box.entry.name }}</a
          >
        } @else {
          <span
            class="sla-xray-tag"
            [class.sla-xray-tag-inside]="box.top < 20"
            [title]="box.entry.why"
            >Custom: {{ box.entry.name }}</span
          >
        }
      </div>
    }
  `,
  styles: `
    // Sits at the top left of the page and lets its outlines hang out of
    // it, so they scroll with the page.
    :host {
      position: absolute;
      top: 0;
      left: 0;
      z-index: 900;
      width: 0;
      height: 0;
      pointer-events: none;
    }

    .sla-xray-box {
      position: absolute;
      box-sizing: border-box;
      border: 2px solid var(--sla-xray-color);
      border-radius: 4px;
      background-color: color-mix(in srgb, var(--sla-xray-color) 6%, transparent);
    }

    .sla-xray-box-custom {
      border-style: dashed;
    }

    .sla-xray-tag {
      position: absolute;
      top: -2px;
      left: -2px;
      transform: translateY(-100%);
      max-width: 220px;
      overflow: hidden;
      padding: 1px 6px;
      border-radius: 4px 4px 4px 0;
      background-color: var(--sla-xray-color);
      color: #fff;
      font: 600 11px/16px system-ui, sans-serif;
      text-decoration: none;
      text-overflow: ellipsis;
      white-space: nowrap;
      pointer-events: auto;
      cursor: pointer;

      &:hover {
        text-decoration: underline;
      }
    }

    .sla-xray-tag-inside {
      transform: none;
      border-radius: 0 0 4px 0;
    }
  `,
})
export class XrayOverlay {
  protected readonly xray = inject(XrayService);
}
