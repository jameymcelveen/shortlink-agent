import { inject, Injectable, InjectionToken, Provider } from '@angular/core';
import { iconPngName } from './icon-art';
import { DEFAULT_ANCHOR, IconAnchor } from './icons';
import { ISO_ICON_ANCHORS } from './iso-icon-anchors';
import { MetroTheme } from './metro-map.model';

/** Where the rendered icon PNGs are served from, and their measured anchors. */
export interface MetroIconConfig {
  /** The folder that holds <id>.<rrggbb>.<theme>.png, relative to the page or absolute. */
  readonly baseUrl: string;
  readonly anchors: Readonly<Record<string, IconAnchor>>;
}

export const METRO_ICON_CONFIG = new InjectionToken<MetroIconConfig>('METRO_ICON_CONFIG', {
  providedIn: 'root',
  factory: () => ({ baseUrl: 'metro-icons', anchors: ISO_ICON_ANCHORS }),
});

/** Points the metro map at another icon folder or anchor set. */
export function provideMetroIcons(config: Partial<MetroIconConfig>): Provider {
  return {
    provide: METRO_ICON_CONFIG,
    useValue: {
      baseUrl: config.baseUrl ?? 'metro-icons',
      anchors: { ...ISO_ICON_ANCHORS, ...config.anchors },
    },
  };
}

/**
 * Finds the rendered PNG for an icon in a line color and look, and the
 * icon's anchor. The PNGs are made by `npm run icons:render`.
 */
@Injectable({ providedIn: 'root' })
export class MetroIconRegistry {
  readonly #config = inject(METRO_ICON_CONFIG);

  public anchor(id: string | undefined): IconAnchor {
    return (id && this.#config.anchors[id]) || DEFAULT_ANCHOR;
  }

  /** The PNG's URL, or null when the id or color is not valid. */
  public url(id: string, color: string, theme: MetroTheme): string | null {
    try {
      return `${this.#config.baseUrl.replace(/\/+$/, '')}/${iconPngName(id, color, theme)}`;
    } catch {
      return null;
    }
  }
}
