import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';
import { ColorModeService } from './color-mode';

/**
 * A small icon button in the header that flips the app between light and
 * dark. It shows a moon in light mode and a sun in dark mode, the mode a
 * click takes you to. The SKY UX icon set has no sun or moon, so the two
 * glyphs are inline SVG drawn to match its 20 px line icons.
 */
@Component({
  selector: 'sla-color-mode-toggle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      class="sky-btn sky-btn-icon-borderless sla-color-mode-button"
      type="button"
      aria-label="Dark mode"
      [attr.title]="label()"
      [attr.aria-pressed]="isDark()"
      (click)="toggle()"
    >
      @if (isDark()) {
        <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
          <circle cx="10" cy="10" r="3.5" />
          <path
            d="M10 2v1.5M10 16.5V18M2 10h1.5M16.5 10H18M4.3 4.3l1.1 1.1M14.6 14.6l1.1 1.1M4.3 15.7l1.1-1.1M14.6 5.4l1.1-1.1"
          />
        </svg>
      } @else {
        <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
          <path d="M15.5 12.6A6.5 6.5 0 0 1 7.4 4.5a6.5 6.5 0 1 0 8.1 8.1Z" />
        </svg>
      }
    </button>
  `,
  styles: `
    .sla-color-mode-button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
      padding: 0;
      border-radius: 50%;
      color: var(--sky-color-icon-default, currentColor);
    }

    svg {
      fill: none;
      stroke: currentColor;
      stroke-width: 1.5;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
})
export class ColorModeToggle {
  readonly #colorMode = inject(ColorModeService);

  protected readonly isDark = computed(() => this.#colorMode.mode() === 'dark');

  protected readonly label = computed(() =>
    this.isDark() ? 'Switch to light mode' : 'Switch to dark mode',
  );

  protected toggle(): void {
    this.#colorMode.set(this.isDark() ? 'light' : 'dark');
  }
}
