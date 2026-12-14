import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { SkyInputBoxModule } from '@skyux/forms';
import {
  SkyAlertModule,
  SkyLabelModule,
  SkyStatusIndicatorModule,
  SkyWaitModule,
} from '@skyux/indicators';
import { SkyBoxModule, SkyDescriptionListModule } from '@skyux/layout';
import { SkyTabsModule } from '@skyux/tabs';
import { firstValueFrom } from 'rxjs';
import { CreatedLinks } from '../../api/created-links';
import { CodeLines } from '../../code/code-lines';
import {
  AgentReview,
  CreatedLink,
  LinkApi,
  LinkStatus,
  Verdict,
} from '../../api/link-api';
import { problemMessage } from '../../api/problem-message';
import { IsoArt } from '../iso-art/iso-art';
import { LIVE_LOG_LINK } from '../../live-log/live-log-link';
import { LiveLogPanel } from '../../live-log/live-log-panel';

/** How a SKY status indicator or label should look for a state. */
type Tone = 'success' | 'warning' | 'danger';

const VERDICT_TONES: Readonly<Record<Verdict, Tone>> = {
  allow: 'success',
  review: 'warning',
  block: 'danger',
};

const STATUS_TEXT: Readonly<Record<LinkStatus, string>> = {
  live: 'Live. It redirects.',
  pending: 'Waiting for you. It does not redirect until you approve it.',
  rejected: 'Rejected. It never redirects.',
};

const STATUS_TONES: Readonly<Record<LinkStatus, Tone>> = {
  live: 'success',
  pending: 'warning',
  rejected: 'danger',
};

/** Plain words for the guardrail flags the API stores with each run. */
const FLAG_TEXT: Readonly<Record<string, string>> = {
  'agent-not-configured': 'No model is set up on this server.',
  'daily-cap-reached': "Today's model calls are used up.",
  'model-error': 'The model could not be reached.',
  'unreadable-answer': "The model's answer could not be read.",
  'prompt-injection': 'The page tried to instruct the reviewer.',
  'page-not-seen': 'The agent could not read the page.',
  'tool-misuse': 'The model asked for something its tool does not allow.',
};

/**
 * Agent trace: send a link to the review agent, replay the run step by step,
 * and approve or reject what it held back. The approve and reject buttons
 * are the human gate, and they work only on links made in this browser.
 */
@Component({
  selector: 'sla-agent-trace',
  imports: [
    CodeLines,
    IsoArt,
    LiveLogPanel,
    ReactiveFormsModule,
    SkyAlertModule,
    SkyBoxModule,
    SkyDescriptionListModule,
    SkyInputBoxModule,
    SkyLabelModule,
    SkyStatusIndicatorModule,
    SkyTabsModule,
    SkyWaitModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './agent-trace.html',
  styleUrl: './agent-trace.scss',
})
export class AgentTrace {
  readonly #api = inject(LinkApi);
  readonly #created = inject(CreatedLinks);

  /** The Live log tab shows only while live logs are on. */
  protected readonly liveLogOn = !!inject(LIVE_LOG_LINK);

  protected readonly form = new FormGroup({
    url: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });

  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly selectedCode = signal<string | null>(null);
  protected readonly run = signal<AgentReview | null>(null);
  protected readonly runError = signal<string | null>(null);
  protected readonly deciding = signal(false);

  /** Links from this session that went through the agent. */
  protected readonly reviewed = computed(() =>
    this.#created.links().filter((link) => link.review),
  );

  protected readonly selected = computed(
    () =>
      this.reviewed().find((link) => link.code === this.selectedCode()) ?? null,
  );

  protected readonly examples: readonly string[] = [
    'https://example.com/docs/getting-started',
    'https://example.test/secure-login-verify-account',
  ];

  protected verdictTone(verdict: Verdict): Tone {
    return VERDICT_TONES[verdict];
  }

  protected statusText(status: LinkStatus | undefined): string {
    return STATUS_TEXT[status ?? 'live'];
  }

  protected statusTone(status: LinkStatus | undefined): Tone {
    return STATUS_TONES[status ?? 'live'];
  }

  protected flagText(flag: string): string {
    return FLAG_TEXT[flag] ?? flag;
  }

  protected useExample(url: string): void {
    this.form.setValue({ url });
  }

  protected async submit(): Promise<void> {
    if (this.form.invalid || this.busy()) {
      this.form.markAllAsTouched();
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    try {
      const link = await firstValueFrom(
        this.#api.create(this.form.getRawValue().url.trim(), true),
      );
      this.#created.add(link);
      this.form.reset();
      await this.select(link);
    } catch (error: unknown) {
      this.error.set(problemMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected async select(link: CreatedLink): Promise<void> {
    this.selectedCode.set(link.code);
    this.run.set(null);
    this.runError.set(null);
    try {
      this.run.set(await firstValueFrom(this.#api.review(link.code)));
    } catch (error: unknown) {
      this.runError.set(problemMessage(error));
    }
  }

  protected async decide(link: CreatedLink, approve: boolean): Promise<void> {
    if (!link.creatorToken || this.deciding()) {
      return;
    }
    this.deciding.set(true);
    this.runError.set(null);
    try {
      const details = await firstValueFrom(
        this.#api.decide(link.code, link.creatorToken, approve),
      );
      this.#created.setStatus(link.code, details.status);
    } catch (error: unknown) {
      this.runError.set(problemMessage(error));
    } finally {
      this.deciding.set(false);
    }
  }
}
