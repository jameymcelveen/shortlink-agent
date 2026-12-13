import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';

/**
 * A drawer on the right of the page that leaves the page usable beside it.
 * The guided tour lives in one, and later tools such as an X-ray view of the
 * page's components can reuse it. It is not modal, so it is a labeled region,
 * not a dialog. Opening it moves focus to its heading, and Escape or the
 * close button closes it. It is 400 px wide, the width SKY UX gives the
 * waterfall progress indicator, and takes the whole screen on phones.
 *
 * We use this instead of the SKY UX flyout because the flyout closes on every
 * route change, and the tour has to stay open while the visitor moves
 * between pages.
 */
@Component({
  selector: 'sla-side-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(keydown.escape)': 'closed.emit()',
  },
  template: `
    <section
      class="sla-side-panel"
      [attr.id]="panelId()"
      [attr.aria-labelledby]="panelId() + '-heading'"
    >
      <header class="sla-side-panel-header">
        <h2
          #heading
          class="sla-side-panel-heading"
          tabindex="-1"
          [attr.id]="panelId() + '-heading'"
        >
          {{ headingText() }}
        </h2>
        <button
          class="sky-btn sky-btn-icon-borderless sla-side-panel-close"
          type="button"
          [attr.aria-label]="'Close ' + headingText()"
          [attr.title]="'Close ' + headingText()"
          (click)="closed.emit()"
        >
          <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
            <path d="M5 5l10 10M15 5L5 15" />
          </svg>
        </button>
      </header>
      <div class="sla-side-panel-body">
        <ng-content />
      </div>
    </section>
  `,
  styles: `
    :host {
      position: fixed;
      inset: 0 0 0 auto;
      z-index: 1000;
      display: block;
      width: min(400px, 100vw);
    }

    .sla-side-panel {
      display: flex;
      flex-direction: column;
      box-sizing: border-box;
      height: 100%;
      border-left: 1px solid var(--sky-color-border-container-base, #dfe3ea);
      background-color: var(--sky-color-background-container-base, #fff);
      box-shadow: -8px 0 24px rgb(0 0 0 / 18%);
      animation: sla-side-panel-in 180ms ease-out;
    }

    .sla-side-panel-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 12px 12px 12px 20px;
      border-bottom: 1px solid var(--sky-color-border-container-base, #dfe3ea);
    }

    .sla-side-panel-heading {
      margin: 0;
      color: var(--sky-color-text-heading, #1b1f27);
      font-size: 1.25rem;
      font-weight: 700;

      &:focus-visible {
        outline: 2px solid var(--sky-color-border-input-focus, #1f5fd6);
        outline-offset: 2px;
      }
    }

    .sla-side-panel-close {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
      padding: 0;
      border-radius: 50%;
      color: var(--sky-color-icon-default, currentColor);

      svg {
        fill: none;
        stroke: currentColor;
        stroke-width: 1.5;
        stroke-linecap: round;
      }
    }

    .sla-side-panel-body {
      flex: 1 1 auto;
      overflow-y: auto;
      padding: 20px;
    }

    @keyframes sla-side-panel-in {
      from {
        transform: translateX(24px);
        opacity: 0;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .sla-side-panel {
        animation: none;
      }
    }
  `,
})
export class SidePanel {
  /** The panel's title, also used to label the region and close button. */
  public readonly headingText = input.required<string>();
  /** The id of the region, for the toggle's aria-controls. */
  public readonly panelId = input.required<string>();
  public readonly closed = output<void>();

  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');

  constructor() {
    afterNextRender(() => this.heading().nativeElement.focus());
  }
}
