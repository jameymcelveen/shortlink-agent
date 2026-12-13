import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import {
  SkyKeyInfoModule,
  SkyLabelModule,
  SkyStatusIndicatorModule,
  SkyWaitModule,
} from '@skyux/indicators';
import { SkyBoxModule } from '@skyux/layout';
import { firstValueFrom } from 'rxjs';
import {
  EvalCase,
  EvalData,
  EvalReport,
  EvalResult,
} from '../../api/eval-data';
import { AgentStatus, LinkApi } from '../../api/link-api';
import { problemMessage } from '../../api/problem-message';
import { IsoArt } from '../iso-art/iso-art';

/** A case with its outcome in the published run, when there is one. */
interface CaseRow {
  readonly testCase: EvalCase;
  readonly result: EvalResult | null;
}

/**
 * Evals: what an eval is, the labeled cases, the latest committed run, and
 * the agent's live budget. A run is published by committing the file that
 * `make evals` writes, so the numbers here always match a commit.
 */
@Component({
  selector: 'sla-evals',
  imports: [
    IsoArt,
    SkyBoxModule,
    SkyKeyInfoModule,
    SkyLabelModule,
    SkyStatusIndicatorModule,
    SkyWaitModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './evals.html',
  styleUrl: './evals.scss',
})
export class Evals implements OnInit {
  readonly #evals = inject(EvalData);
  readonly #api = inject(LinkApi);

  protected readonly loading = signal(true);
  protected readonly casesError = signal<string | null>(null);
  protected readonly cases = signal<readonly EvalCase[]>([]);
  protected readonly latest = signal<EvalReport | null>(null);
  protected readonly status = signal<AgentStatus | null>(null);
  protected readonly statusError = signal<string | null>(null);

  protected readonly rows = computed((): readonly CaseRow[] => {
    const results = this.latest()?.results ?? [];
    return this.cases().map((testCase) => ({
      testCase,
      result: results.find((result) => result.id === testCase.id) ?? null,
    }));
  });

  public async ngOnInit(): Promise<void> {
    await Promise.all([this.#loadFiles(), this.#loadStatus()]);
    this.loading.set(false);
  }

  protected percent(rate: number): string {
    return `${Math.round(rate * 100)}%`;
  }

  async #loadFiles(): Promise<void> {
    try {
      const [cases, latest] = await Promise.all([
        firstValueFrom(this.#evals.cases()),
        firstValueFrom(this.#evals.latest()),
      ]);
      this.cases.set(cases);
      this.latest.set(latest);
    } catch (error: unknown) {
      this.casesError.set(problemMessage(error));
    }
  }

  async #loadStatus(): Promise<void> {
    try {
      this.status.set(await firstValueFrom(this.#api.agentStatus()));
    } catch (error: unknown) {
      this.statusError.set(problemMessage(error));
    }
  }
}
