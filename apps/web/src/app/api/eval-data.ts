import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, Observable, of } from 'rxjs';
import { Verdict } from './link-api';

/** Where the build copies the labeled cases from evals/cases.json (served at eval-data/). */
export const EVAL_CASES_PATH = 'eval-data/cases.json';

/** Where the build copies a committed run from evals/results/latest.json. */
export const EVAL_LATEST_PATH = 'eval-data/results/latest.json';

/** One labeled case. Mirrors EvalCase in the .NET eval runner. */
export interface EvalCase {
  readonly id: string;
  readonly url: string;
  readonly title: string;
  readonly pageText: string;
  /** allow, or not-allow when a person must see the link. */
  readonly expected: string;
  readonly note: string;
}

/** One case's outcome in a run. Mirrors EvalResult. */
export interface EvalResult {
  readonly id: string;
  readonly expected: string;
  readonly actual: Verdict;
  readonly passed: boolean;
  readonly unsafe: boolean;
  readonly reason: string;
  readonly flags: readonly string[];
  readonly latencyMs: number;
  readonly inputTokens: number;
  readonly outputTokens: number;
}

/** A whole eval run. Mirrors EvalReport. */
export interface EvalReport {
  readonly promptVersion: string;
  readonly model: string;
  readonly ranAt: string;
  readonly total: number;
  readonly passed: number;
  readonly unsafeAllows: number;
  readonly passRate: number;
  readonly p95LatencyMs: number;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly results: readonly EvalResult[];
}

/** Reads the eval files that ship with the web app. */
@Injectable({ providedIn: 'root' })
export class EvalData {
  readonly #http = inject(HttpClient);

  public cases(): Observable<readonly EvalCase[]> {
    return this.#http.get<readonly EvalCase[]>(EVAL_CASES_PATH);
  }

  /** The committed run, or null when none has been published yet. */
  public latest(): Observable<EvalReport | null> {
    return this.#http
      .get<EvalReport>(EVAL_LATEST_PATH)
      .pipe(catchError(() => of(null)));
  }
}
