import { inject, Injectable, InjectionToken, Provider } from '@angular/core';
import { DEFAULT_ANCHOR, IconAnchor, iconPath } from './icons';
import { ISO_ICON_ANCHORS } from './iso-icon-anchors';

/** Where the icon SVGs are served from, and their measured anchors. */
export interface MetroIconConfig {
  /**
   * The folder that holds <pack>/shadow/<id>.svg, relative to the page or
   * absolute. The icons are licensed, so the deploy fills this folder; the
   * repo never does.
   */
  readonly baseUrl: string;
  readonly anchors: Readonly<Record<string, IconAnchor>>;
}

export const METRO_ICON_CONFIG = new InjectionToken<MetroIconConfig>('METRO_ICON_CONFIG', {
  providedIn: 'root',
  factory: () => ({ baseUrl: 'iso-icons', anchors: ISO_ICON_ANCHORS }),
});

/** Points the metro map at another icon folder or anchor set. */
export function provideMetroIcons(config: Partial<MetroIconConfig>): Provider {
  return {
    provide: METRO_ICON_CONFIG,
    useValue: {
      baseUrl: config.baseUrl ?? 'iso-icons',
      anchors: { ...ISO_ICON_ANCHORS, ...config.anchors },
    },
  };
}

/**
 * Loads icon SVG text by id, once per id. A missing icon resolves to null,
 * and the map then shows the station without art, so a clone of the public
 * repo still renders every map.
 */
@Injectable({ providedIn: 'root' })
export class MetroIconRegistry {
  readonly #config = inject(METRO_ICON_CONFIG);
  readonly #cache = new Map<string, Promise<string | null>>();

  public anchor(id: string | undefined): IconAnchor {
    return (id && this.#config.anchors[id]) || DEFAULT_ANCHOR;
  }

  public load(id: string): Promise<string | null> {
    let pending = this.#cache.get(id);
    if (!pending) {
      pending = this.#fetch(id);
      this.#cache.set(id, pending);
    }
    return pending;
  }

  async #fetch(id: string): Promise<string | null> {
    try {
      const base = this.#config.baseUrl.replace(/\/+$/, '');
      const response = await fetch(`${base}/${iconPath(id)}`);
      const type = response.headers.get('content-type') ?? '';
      if (!response.ok || !type.includes('svg')) {
        return null;
      }
      return await response.text();
    } catch {
      return null;
    }
  }
}
