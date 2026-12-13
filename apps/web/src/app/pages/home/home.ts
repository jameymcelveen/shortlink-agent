import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SkyInputBoxModule } from '@skyux/forms';
import { SkyStatusIndicatorModule, SkyWaitModule } from '@skyux/indicators';
import { firstValueFrom } from 'rxjs';
import { CreatedLinks } from '../../api/created-links';
import { LinkApi } from '../../api/link-api';
import { problemMessage } from '../../api/problem-message';
import { HOME_PATH, SHOWCASE_PAGES } from '../showcase-pages';

/** The accent hues the Home cards and rule tiles use. */
type Accent = 'blue' | 'purple' | 'teal' | 'orange';

/** One of the house rules shown under the hero form. */
interface HouseRule {
  readonly figure: string;
  readonly text: string;
  /** Whether the code enforces this rule today, or a later slice adds it. */
  readonly status: string;
  readonly accent: Accent;
}

/** Card accents from the approved Home sketch, by page path. */
const CARD_ACCENTS: Readonly<Record<string, Accent>> = {
  'api-explorer': 'orange',
  'agent-trace': 'purple',
  evals: 'teal',
  security: 'orange',
  architecture: 'blue',
  'how-its-built': 'purple',
};

/**
 * The landing page: a hero card that shortens a link for real, one card per
 * demo page with its own isometric art, and a banner that opens the slides.
 * Overview has no card: the hero form leads there, and so does its tab.
 */
@Component({
  selector: 'sla-home',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    SkyInputBoxModule,
    SkyStatusIndicatorModule,
    SkyWaitModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  readonly #api = inject(LinkApi);
  readonly #created = inject(CreatedLinks);
  readonly #router = inject(Router);

  protected readonly cards = SHOWCASE_PAGES.filter(
    (page) => page.path !== HOME_PATH && page.path in CARD_ACCENTS,
  ).map((page) => ({ ...page, accent: CARD_ACCENTS[page.path] }));

  protected readonly rules: readonly HouseRule[] = [
    {
      figure: '7 days',
      text: 'Visitor links expire, and you approve only your own.',
      status: 'Arrives with the review agent.',
      accent: 'blue',
    },
    {
      figure: '1 person',
      text: 'Approves every risky link. The agent never publishes alone.',
      status: 'Arrives with the review agent.',
      accent: 'purple',
    },
    {
      figure: '0',
      text: 'Outbound addresses that skip the SSRF guard.',
      status: 'Enforced today.',
      accent: 'teal',
    },
  ];

  protected readonly shortenForm = new FormGroup({
    url: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });
  protected readonly busy = signal(false);
  protected readonly error = signal<string | undefined>(undefined);

  protected async shorten(): Promise<void> {
    this.error.set(undefined);
    if (this.shortenForm.invalid) {
      this.shortenForm.markAllAsTouched();
      return;
    }
    this.busy.set(true);
    try {
      const url = this.shortenForm.controls.url.value.trim();
      const link = await firstValueFrom(this.#api.create(url));
      this.#created.add(link);
      await this.#router.navigate(['/overview']);
    } catch (error: unknown) {
      this.error.set(problemMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
