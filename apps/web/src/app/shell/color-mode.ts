import { DOCUMENT, inject, Injectable, signal } from '@angular/core';
import { SkyThemeMode, SkyThemeService } from '@skyux/theme';

export type ColorMode = 'light' | 'dark';

const STORAGE_KEY = 'sla-color-mode';

/**
 * Light or dark, on top of the SKY UX modern theme. The first visit follows
 * the system setting; a choice made with the toggle is remembered in this
 * browser.
 */
@Injectable({ providedIn: 'root' })
export class ColorModeService {
  readonly #theme = inject(SkyThemeService);
  readonly #window = inject(DOCUMENT).defaultView;
  readonly #mode = signal<ColorMode>(this.#initialMode());

  public readonly mode = this.#mode.asReadonly();

  constructor() {
    this.#apply(this.#mode());
  }

  public set(mode: ColorMode): void {
    this.#mode.set(mode);
    this.#apply(mode);
    try {
      this.#window?.localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // Storage can be blocked. The choice still holds for this visit.
    }
  }

  #apply(mode: ColorMode): void {
    this.#theme.setThemeMode(SkyThemeMode.presets[mode]);
  }

  #initialMode(): ColorMode {
    const saved = this.#saved();
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
    return this.#window?.matchMedia?.('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }

  #saved(): string | null {
    try {
      return this.#window?.localStorage.getItem(STORAGE_KEY) ?? null;
    } catch {
      return null;
    }
  }
}
