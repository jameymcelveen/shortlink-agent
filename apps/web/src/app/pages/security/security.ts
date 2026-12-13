import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import {
  SkyAlertModule,
  SkyLabelModule,
  SkyStatusIndicatorModule,
  SkyWaitModule,
} from '@skyux/indicators';
import { SkyBoxModule } from '@skyux/layout';
import { firstValueFrom } from 'rxjs';
import { CreatedLinks } from '../../api/created-links';
import {
  AgentReview,
  BurstReply,
  CreatedLink,
  LinkApi,
  LinkDetails,
} from '../../api/link-api';
import { problemMessage } from '../../api/problem-message';
import { ColorModeService } from '../../shell/color-mode';
import securityArt from './security.art.json';

/** The addresses the SSRF demo tries. Fixed here, never typed by a visitor. */
export const SSRF_TARGETS: readonly string[] = [
  'http://169.254.169.254/latest/meta-data/',
  'http://localhost:8080/admin',
  'http://10.0.0.5/',
];

/** The risky link the human gate demo sends to the agent. */
export const GATE_TARGET = 'https://example.test/secure-login-verify-account';

/** The most requests one burst sends before it gives up waiting for a 429. */
export const BURST_LIMIT = 80;

/** The demos, in page order, each with its isometric icon. */
export type SecurityDemo = 'ssrf' | 'burst' | 'injection' | 'gate' | 'geo';
const DEMOS: readonly SecurityDemo[] = [
  'ssrf',
  'burst',
  'injection',
  'gate',
  'geo',
];

/**
 * The icon for each demo, rendered to PNG by `npm run icons:art` from
 * security.art.json (same order as DEMOS). The licensed SVGs stay out of
 * the repo.
 */
export function securityArtSrc(
  demo: SecurityDemo,
  theme: 'day' | 'night',
): string {
  const art = securityArt[DEMOS.indexOf(demo)];
  return `iso-art/${art.id}.${art.color.slice(1)}.${theme}.png`;
}

/** What happened when the SSRF demo tried one address. */
interface SsrfResult {
  readonly url: string;
  readonly refused: boolean;
  readonly message: string;
}

/** The burst so far: how many went through and the first refusal. */
interface BurstResult {
  readonly sent: number;
  readonly accepted: number;
  readonly refusedAt: number | null;
  readonly retryAfter: string | null;
}

/** The human gate demo: the link as created and as the API sees it now. */
interface GateResult {
  readonly link: CreatedLink;
  readonly details: LinkDetails;
}

/**
 * Security demos: one box per guardrail, each with a Try it button that calls
 * the real API. Every target is fixed in code, so a visitor can watch the
 * guards work but cannot point the fetcher at a host of their choosing.
 */
@Component({
  selector: 'sla-security',
  imports: [
    SkyAlertModule,
    SkyBoxModule,
    SkyLabelModule,
    SkyStatusIndicatorModule,
    SkyWaitModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './security.html',
  styleUrl: './security.scss',
})
export class Security {
  readonly #api = inject(LinkApi);
  readonly #created = inject(CreatedLinks);
  readonly #colorMode = inject(ColorModeService);

  readonly #artTheme = computed(() =>
    this.#colorMode.mode() === 'dark' ? 'night' : 'day',
  );

  protected art(demo: SecurityDemo): string {
    return securityArtSrc(demo, this.#artTheme());
  }

  protected readonly ssrfTargets = SSRF_TARGETS;
  protected readonly gateTarget = GATE_TARGET;
  protected readonly burstLimit = BURST_LIMIT;

  protected readonly ssrfBusy = signal(false);
  protected readonly ssrf = signal<readonly SsrfResult[]>([]);

  protected readonly burstBusy = signal(false);
  protected readonly burst = signal<BurstResult | null>(null);

  protected readonly injectionBusy = signal(false);
  protected readonly injection = signal<AgentReview | null>(null);
  protected readonly injectionError = signal<string | null>(null);

  protected readonly gateBusy = signal(false);
  protected readonly gate = signal<GateResult | null>(null);
  protected readonly gateError = signal<string | null>(null);

  /** Tries each private address. A created link would mean the guard failed. */
  protected async runSsrf(): Promise<void> {
    if (this.ssrfBusy()) {
      return;
    }
    this.ssrfBusy.set(true);
    this.ssrf.set([]);
    for (const url of SSRF_TARGETS) {
      let result: SsrfResult;
      try {
        const link = await firstValueFrom(this.#api.create(url));
        result = {
          url,
          refused: false,
          message: `Not refused: ${link.shortUrl}`,
        };
      } catch (error: unknown) {
        result = { url, refused: true, message: problemMessage(error) };
      }
      this.ssrf.update((results) => [...results, result]);
    }
    this.ssrfBusy.set(false);
  }

  /** Sends requests one at a time until the API answers 429. */
  protected async runBurst(): Promise<void> {
    if (this.burstBusy()) {
      return;
    }
    this.burstBusy.set(true);
    let state: BurstResult = {
      sent: 0,
      accepted: 0,
      refusedAt: null,
      retryAfter: null,
    };
    this.burst.set(state);
    for (let i = 1; i <= BURST_LIMIT; i++) {
      const reply: BurstReply = await firstValueFrom(this.#api.burstOnce());
      state = {
        sent: i,
        accepted: state.accepted + (reply.status === 200 ? 1 : 0),
        refusedAt: reply.status === 429 ? i : null,
        retryAfter: reply.retryAfter,
      };
      this.burst.set(state);
      if (reply.status === 429 || reply.status === 0) {
        break;
      }
    }
    this.burstBusy.set(false);
  }

  protected async runInjection(): Promise<void> {
    if (this.injectionBusy()) {
      return;
    }
    this.injectionBusy.set(true);
    this.injection.set(null);
    this.injectionError.set(null);
    try {
      this.injection.set(await firstValueFrom(this.#api.injectionDemo()));
    } catch (error: unknown) {
      this.injectionError.set(problemMessage(error));
    } finally {
      this.injectionBusy.set(false);
    }
  }

  /** Sends a risky link to the agent, then asks the API where it stands. */
  protected async runGate(): Promise<void> {
    if (this.gateBusy()) {
      return;
    }
    this.gateBusy.set(true);
    this.gate.set(null);
    this.gateError.set(null);
    try {
      const link = await firstValueFrom(this.#api.create(GATE_TARGET, true));
      this.#created.add(link);
      const details = await firstValueFrom(this.#api.details(link.code));
      this.gate.set({ link, details });
    } catch (error: unknown) {
      this.gateError.set(problemMessage(error));
    } finally {
      this.gateBusy.set(false);
    }
  }
}
