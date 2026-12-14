import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { XrayService } from './xray';

/**
 * Draws the X-ray view over the page: a colored outline around each
 * component on screen, with a small tag that names it. A SKY UX tag links
 * to that component's page in the SKY UX docs. Custom pieces are red, and
 * their tag says why they are custom. The outlines let clicks through, so
 * the page still works with the X-ray on. They are placed in page
 * coordinates, so they scroll with what they outline. Outlines in the
 * sticky header are pinned to the window instead, so they stay with it.
 */
@Component({
  selector: 'sla-xray-overlay',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'data-xray-ignore': '',
    'aria-hidden': 'true',
  },
  imports: [NgTemplateOutlet],
  template: `
    <div class="sla-xray-layer">
      @for (box of xray.pageBoxes(); track box.key) {
        <ng-container
          *ngTemplateOutlet="outline; context: { $implicit: box }"
        />
      }
    </div>
    <div class="sla-xray-layer sla-xray-layer-pinned">
      @for (box of xray.pinnedBoxes(); track box.key) {
        <ng-container
          *ngTemplateOutlet="outline; context: { $implicit: box }"
        />
      }
    </div>
    <ng-template #outline let-box>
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
    </ng-template>
  `,
  styles: `
    // Sits at the top left of the page and lets its outlines hang out of
    // it, so they scroll with the page. The page layer sits under the
    // sticky header (z-index 950), so outlines slide under it as the page
    // scrolls. The pinned layer, for outlines in the header, is fixed to
    // the window and sits over the header. Both stay under side panels.
    :host {
      position: absolute;
      top: 0;
      left: 0;
      width: 0;
      height: 0;
      pointer-events: none;
    }

    .sla-xray-layer {
      position: absolute;
      top: 0;
      left: 0;
      z-index: 900;
    }

    .sla-xray-layer-pinned {
      position: fixed;
      z-index: 960;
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
