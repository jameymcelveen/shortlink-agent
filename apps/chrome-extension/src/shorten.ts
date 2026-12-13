/** Talks to the ShortLink Agent API. Every call takes its fetch function, so the tests need no network. */

export type LinkStatus = 'live' | 'pending' | 'rejected';
export type Verdict = 'allow' | 'review' | 'block';

export interface ReviewSummary {
  verdict: Verdict;
  reason: string;
  suggestedAlias: string | null;
  flags: string[];
}

/** The body of 201 Created from POST /links. */
export interface CreatedLink {
  code: string;
  shortUrl: string;
  status: LinkStatus;
  creatorToken: string;
  expiresAt: string | null;
  review: ReviewSummary | null;
  notice: string | null;
}

/** The body of 200 OK from POST /links/{code}/approve and /reject. */
export interface LinkDetails {
  code: string;
  shortUrl: string;
  url: string;
  status: LinkStatus;
  review: ReviewSummary | null;
}

export interface Api {
  baseUrl: string;
  fetch: typeof fetch;
}

export type Failure =
  | { kind: 'rate-limited'; message: string; retryAfterSeconds: number | null }
  | { kind: 'refused'; message: string }
  | { kind: 'unreachable'; message: string };

export type Outcome<T> = { kind: 'ok'; value: T } | Failure;

/** The API sends the creator token in this header to prove who may approve or reject. */
export const creatorTokenHeader = 'X-Creator-Token';

/** Only ordinary web pages can be shortened. Browser pages, files and extension pages are refused here. */
export function isShortenable(url: string | undefined): url is string {
  if (!url) {
    return false;
  }
  try {
    const { protocol } = new URL(url);
    return protocol === 'https:' || protocol === 'http:';
  } catch {
    return false;
  }
}

/** Creates a short link with the review agent switched on, so the agent reads the page before it goes live. */
export function createShortLink(
  api: Api,
  pageUrl: string,
): Promise<Outcome<CreatedLink>> {
  return send<CreatedLink>(api, '/links', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: pageUrl, review: true }),
  });
}

/** Approves or rejects a pending link. Only the creator token from createShortLink is accepted. */
export function decide(
  api: Api,
  code: string,
  creatorToken: string,
  approve: boolean,
): Promise<Outcome<LinkDetails>> {
  const action = approve ? 'approve' : 'reject';
  return send<LinkDetails>(
    api,
    `/links/${encodeURIComponent(code)}/${action}`,
    {
      method: 'POST',
      headers: { [creatorTokenHeader]: creatorToken },
    },
  );
}

async function send<T>(
  api: Api,
  path: string,
  init: RequestInit,
): Promise<Outcome<T>> {
  let response: Response;
  try {
    response = await api.fetch(new URL(path, api.baseUrl), {
      ...init,
      credentials: 'omit',
    });
  } catch {
    return {
      kind: 'unreachable',
      message:
        'The short link service could not be reached. Check your connection and try again.',
    };
  }

  if (response.ok) {
    return { kind: 'ok', value: (await response.json()) as T };
  }

  const message = await problemMessage(response);
  if (response.status === 429) {
    return {
      kind: 'rate-limited',
      message,
      retryAfterSeconds: retryAfter(response),
    };
  }
  return { kind: 'refused', message };
}

/** Reads the detail from an RFC 9457 problem response, or falls back to a plain sentence. */
async function problemMessage(response: Response): Promise<string> {
  try {
    const problem = (await response.json()) as {
      detail?: unknown;
      title?: unknown;
    };
    if (typeof problem.detail === 'string' && problem.detail) {
      return problem.detail;
    }
    if (typeof problem.title === 'string' && problem.title) {
      return problem.title;
    }
  } catch {
    // Not JSON. Use the fallback below.
  }
  return `The short link service answered ${response.status}.`;
}

function retryAfter(response: Response): number | null {
  const seconds = Number(response.headers.get('Retry-After'));
  return Number.isFinite(seconds) && seconds > 0 ? seconds : null;
}
