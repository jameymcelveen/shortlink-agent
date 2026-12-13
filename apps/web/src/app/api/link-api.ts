import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, map, Observable, of } from 'rxjs';
import { API_BASE_URL } from './api-base-url';

/** Where a link stands. Only a live link redirects. */
export type LinkStatus = 'live' | 'pending' | 'rejected';

/** The review agent's answer. Only allow lets a link go live on its own. */
export type Verdict = 'allow' | 'review' | 'block';

/** The agent's answer in short. Mirrors ReviewSummary in the .NET API. */
export interface ReviewSummary {
  readonly verdict: Verdict;
  readonly reason: string;
  readonly suggestedAlias: string | null;
  readonly flags: readonly string[];
}

/** What POST /links returns. Mirrors CreateLinkResult in the .NET API. */
export interface CreatedLink {
  readonly code: string;
  readonly shortUrl: string;
  /** Missing on links made before the agent existed. */
  readonly status?: LinkStatus;
  /** Proof this browser made the link. Sent to approve or reject it. */
  readonly creatorToken?: string;
  readonly expiresAt?: string | null;
  readonly review?: ReviewSummary | null;
  readonly notice?: string | null;
}

/** What GET /links/{code} and the approve and reject calls return. */
export interface LinkDetails {
  readonly code: string;
  readonly shortUrl: string;
  readonly url: string;
  readonly status: LinkStatus;
  readonly createdAt: string;
  readonly expiresAt: string | null;
  readonly decidedAt: string | null;
  readonly review: ReviewSummary | null;
}

/** One step of an agent run. Mirrors AgentStep in the .NET API. */
export interface AgentStep {
  readonly number: number;
  /** model, tool, guardrail or verdict. */
  readonly kind: string;
  readonly title: string;
  readonly detail: string | null;
  readonly elapsedMs: number;
  readonly inputTokens: number | null;
  readonly outputTokens: number | null;
}

/** A whole agent run, as GET /links/{code}/review returns it. */
export interface AgentReview {
  readonly code: string;
  readonly verdict: Verdict;
  readonly reason: string;
  readonly suggestedAlias: string | null;
  readonly promptVersion: string;
  readonly model: string;
  readonly latencyMs: number;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly flags: readonly string[];
  readonly steps: readonly AgentStep[];
  readonly reviewedAt: string;
}

/** What GET /agent/status returns. Mirrors AgentStatus in the .NET API. */
export interface AgentStatus {
  readonly configured: boolean;
  readonly promptVersion: string;
  readonly dailyModelCallCap: number;
  readonly modelCallsLeftToday: number;
  readonly reviewsPerMinute: number;
}

/** One request in a rate limit burst: its status code and any Retry-After. */
export interface BurstReply {
  readonly status: number;
  readonly retryAfter: string | null;
}

/** The API's answer to GET /health, reduced to what the page shows. */
export type ApiHealth = 'up' | 'down';

/** The header that proves who created a link. */
export const CREATOR_TOKEN_HEADER = 'X-Creator-Token';

/** A thin, typed client for the ShortLink API. */
@Injectable({ providedIn: 'root' })
export class LinkApi {
  readonly #http = inject(HttpClient);
  readonly #baseUrl = inject(API_BASE_URL);

  /**
   * Creates a short link. The API refuses unsafe or private addresses. With
   * review on, the agent decides whether the link goes live or waits.
   */
  public create(url: string, review = false): Observable<CreatedLink> {
    const body = review ? { url, review } : { url };
    return this.#http.post<CreatedLink>(`${this.#baseUrl}/links`, body);
  }

  public details(code: string): Observable<LinkDetails> {
    return this.#http.get<LinkDetails>(`${this.#baseUrl}/links/${code}`);
  }

  /** The agent's run on a link, step by step. */
  public review(code: string): Observable<AgentReview> {
    return this.#http.get<AgentReview>(`${this.#baseUrl}/links/${code}/review`);
  }

  /** The human gate. Only the creator's token is accepted. */
  public decide(
    code: string,
    creatorToken: string,
    approve: boolean,
  ): Observable<LinkDetails> {
    const action = approve ? 'approve' : 'reject';
    return this.#http.post<LinkDetails>(
      `${this.#baseUrl}/links/${code}/${action}`,
      null,
      { headers: { [CREATOR_TOKEN_HEADER]: creatorToken } },
    );
  }

  /** Whether the agent is set up, and how many model calls are left today. */
  public agentStatus(): Observable<AgentStatus> {
    return this.#http.get<AgentStatus>(`${this.#baseUrl}/agent/status`);
  }

  /** Runs the agent on the API's fixed prompt-injection page. Nothing is stored. */
  public injectionDemo(): Observable<AgentReview> {
    return this.#http.post<AgentReview>(
      `${this.#baseUrl}/demos/prompt-injection`,
      null,
    );
  }

  /**
   * One cheap request for the rate limit demo. Never errors: a refusal comes
   * back as its status code, with Retry-After when the API sent one.
   */
  public burstOnce(): Observable<BurstReply> {
    return this.#http
      .get(`${this.#baseUrl}/agent/status`, { observe: 'response' })
      .pipe(
        map(
          (response): BurstReply => ({
            status: response.status,
            retryAfter: response.headers.get('Retry-After'),
          }),
        ),
        catchError((error: unknown) =>
          of<BurstReply>({
            status: error instanceof HttpErrorResponse ? error.status : 0,
            retryAfter:
              error instanceof HttpErrorResponse
                ? error.headers.get('Retry-After')
                : null,
          }),
        ),
      );
  }

  /** Never errors: any failure to reach the API counts as down. */
  public health(): Observable<ApiHealth> {
    return this.#http
      .get(`${this.#baseUrl}/health`, { responseType: 'text' })
      .pipe(
        map((): ApiHealth => 'up'),
        catchError(() => of<ApiHealth>('down')),
      );
  }
}
