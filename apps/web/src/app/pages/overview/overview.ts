import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { SkyStatusIndicatorModule } from '@skyux/indicators';
import { RouterLink } from '@angular/router';
import {
  MetroMapComponent,
  MetroTheme,
  toMetroMap,
} from '@shortlink-agent/metro-map';
import { SkyBoxModule } from '@skyux/layout';
import { CreatedLinks } from '../../api/created-links';
import { LinkApi } from '../../api/link-api';
import { ColorModeService } from '../../shell/color-mode';
import { IsoArt } from '../iso-art/iso-art';
import { PageArtName } from '../iso-art/page-art';
import howItFits from './how-it-fits.map.json';

/**
 * The same picture as "How it fits together" in the README: every service a
 * link touches, one colored line per path. Checked once at load, so a broken
 * map file fails loudly in tests.
 */
export const HOW_IT_FITS_MAP = toMetroMap(howItFits);

/** A common action on Overview, shown as a card with its isometric art. */
interface OverviewAction {
  readonly path: string;
  readonly art: PageArtName;
  readonly title: string;
  readonly details: string;
}

/**
 * The action hub: the links this visitor just made, what needs attention,
 * the common actions, a short note on what the project is and a map of how
 * its parts fit together.
 */
@Component({
  selector: 'sla-overview',
  imports: [
    IsoArt,
    MetroMapComponent,
    RouterLink,
    SkyBoxModule,
    SkyStatusIndicatorModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './overview.html',
  styleUrl: './overview.scss',
})
export class Overview {
  protected readonly links = inject(CreatedLinks).links;
  protected readonly pending = computed(() =>
    this.links().filter((link) => link.status === 'pending'),
  );
  protected readonly health = toSignal(inject(LinkApi).health());
  protected readonly howItFits = HOW_IT_FITS_MAP;
  /** Night glow in dark mode, day in light, like the Architecture tab. */
  protected readonly mapTheme = computed<MetroTheme>(() =>
    this.#colorMode.mode() === 'dark' ? 'night' : 'day',
  );

  readonly #colorMode = inject(ColorModeService);

  protected readonly actions: readonly OverviewAction[] = [
    {
      path: 'home',
      art: 'actionShorten',
      title: 'Shorten a link',
      details:
        'Paste an address on Home and get a short code from the live API.',
    },
    {
      path: 'agent-trace',
      art: 'actionAgent',
      title: 'Ask the agent',
      details:
        'Send a link to the review agent, replay its run step by step, and approve or reject what it holds back.',
    },
    {
      path: 'security',
      art: 'actionSecurity',
      title: 'Run a security demo',
      details:
        'Watch the SSRF guard, rate limits and prompt-injection tripwire refuse bad requests.',
    },
    {
      path: 'architecture',
      art: 'actionTour',
      title: 'Start the tour',
      details: 'Ride the metro map from the browser to the model and back.',
    },
  ];
}
