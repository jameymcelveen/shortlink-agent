import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { SkyStatusIndicatorModule } from '@skyux/indicators';
import { SkyActionButtonModule, SkyBoxModule } from '@skyux/layout';
import { CreatedLinks } from '../../api/created-links';
import { LinkApi } from '../../api/link-api';

/** A common action on Overview, shown as a SKY UX action button. */
interface OverviewAction {
  readonly path: string;
  readonly icon: string;
  readonly title: string;
  readonly details: string;
}

/**
 * The action hub: the links this visitor just made, what needs attention,
 * the common actions and a short note on what the project is.
 */
@Component({
  selector: 'sla-overview',
  imports: [SkyActionButtonModule, SkyBoxModule, SkyStatusIndicatorModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './overview.html',
  styleUrl: './overview.scss',
})
export class Overview {
  protected readonly links = inject(CreatedLinks).links;
  protected readonly health = toSignal(inject(LinkApi).health());

  protected readonly actions: readonly OverviewAction[] = [
    {
      path: 'home',
      icon: 'link',
      title: 'Shorten a link',
      details:
        'Paste an address on Home and get a short code from the live API.',
    },
    {
      path: 'security',
      icon: 'shield-keyhole',
      title: 'Run a security demo',
      details:
        'See the SSRF guard and rate limits refuse bad requests. Arrives in a later slice.',
    },
    {
      path: 'architecture',
      icon: 'vehicle-subway',
      title: 'Start the tour',
      details:
        'Ride the metro map from the browser to the model and back. Arrives in a later slice.',
    },
  ];
}
