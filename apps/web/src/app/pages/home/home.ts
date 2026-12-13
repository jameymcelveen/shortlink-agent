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
import { SkyIconModule } from '@skyux/icon';
import { SkyStatusIndicatorModule, SkyWaitModule } from '@skyux/indicators';
import {
  SkyActionButtonModule,
  SkyBoxModule,
  SkyFluidGridModule,
} from '@skyux/layout';
import { firstValueFrom } from 'rxjs';
import { CreatedLinks } from '../../api/created-links';
import { LinkApi } from '../../api/link-api';
import { problemMessage } from '../../api/problem-message';
import { HOME_PATH, SHOWCASE_PAGES } from '../showcase-pages';

/** One of the house rules shown under the hero form. */
interface HouseRule {
  readonly figure: string;
  readonly text: string;
  /** Whether the code enforces this rule today, or a later slice adds it. */
  readonly status: string;
}

/**
 * The landing page: a hero card that shortens a link for real, then one card
 * per showcase page and a banner that opens the slides.
 */
@Component({
  selector: 'sla-home',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    SkyActionButtonModule,
    SkyBoxModule,
    SkyFluidGridModule,
    SkyIconModule,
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
    (page) => page.path !== HOME_PATH,
  );

  protected readonly rules: readonly HouseRule[] = [
    {
      figure: '0',
      text: 'Outbound addresses that skip the SSRF guard.',
      status: 'Enforced today.',
    },
    {
      figure: '1 person',
      text: 'Approves every risky link. The agent never publishes alone.',
      status: 'Arrives with the review agent.',
    },
    {
      figure: '7 days',
      text: 'Visitor links expire, and you approve only your own.',
      status: 'Arrives with the review agent.',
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
