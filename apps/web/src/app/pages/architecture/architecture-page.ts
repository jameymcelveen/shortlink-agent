import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { MetroMapComponent, MetroTheme, toMetroMap } from '@shortlink-agent/metro-map';
import { SkyBoxModule } from '@skyux/layout';
import architectureMap from './architecture.map.json';

/** Checked once at load, so a broken map file fails loudly in tests. */
export const ARCHITECTURE_MAP = toMetroMap(architectureMap);

/**
 * The Architecture tab: a metro map of how one short link travels.
 * The map data lives in architecture.map.json next to this file.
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
        <button
          type="button"
          class="sky-btn sky-btn-default sky-margin-stacked-lg"
          (click)="toggleTheme()"
        >
          {{ theme() === 'night' ? 'Show day look' : 'Show night look' }}
        </button>
        <sla-metro-map [map]="map" [theme]="theme()" />
      </sky-box-content>
    </sky-box>
  `,
})
export class ArchitecturePage {
  protected readonly map = ARCHITECTURE_MAP;
  protected readonly theme = signal<MetroTheme>(ARCHITECTURE_MAP.theme ?? 'night');

  protected toggleTheme(): void {
    this.theme.update((t) => (t === 'night' ? 'day' : 'night'));
  }
}
