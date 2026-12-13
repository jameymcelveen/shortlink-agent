import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MetroMapComponent, MetroTheme, toMetroMap } from '@shortlink-agent/metro-map';
import { SkyBoxModule } from '@skyux/layout';
import { ColorModeService } from '../../shell/color-mode';
import architectureMap from './architecture.map.json';

/** Checked once at load, so a broken map file fails loudly in tests. */
export const ARCHITECTURE_MAP = toMetroMap(architectureMap);

/**
 * The Architecture tab: a metro map of how one short link travels.
 * The map data lives in architecture.map.json next to this file, and its
 * look follows the app's dark mode toggle.
 */
@Component({
  selector: 'sla-architecture-page',
  imports: [MetroMapComponent, SkyBoxModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <sky-box headingLevel="2" headingText="Architecture">
      <sky-box-content>
        <p class="sky-margin-stacked-lg">
          Each colored line is one path through the system. Stations are the
          services a request passes, and a moving light shows traffic on the
          line. The agent stations are the design for the next slice.
        </p>
        <sla-metro-map [map]="map" [theme]="theme()" />
      </sky-box-content>
    </sky-box>
  `,
})
export class ArchitecturePage {
  protected readonly map = ARCHITECTURE_MAP;
  /** The map follows the app's color mode: night glow in dark mode, day in light. */
  protected readonly theme = computed<MetroTheme>(() =>
    this.#colorMode.mode() === 'dark' ? 'night' : 'day',
  );

  readonly #colorMode = inject(ColorModeService);
}
