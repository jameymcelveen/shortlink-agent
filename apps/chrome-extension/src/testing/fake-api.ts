import type {
  Api,
  CreatedLink,
  LinkDetails,
  ReviewSummary,
} from '../shorten.js';

export interface Call {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: unknown;
  credentials: RequestCredentials | undefined;
}

/** A scripted API: each call takes the next response in order and is recorded for the test to check. */
export function fakeApi(...responses: (Response | Error)[]): {
  api: Api;
  calls: Call[];
} {
  const calls: Call[] = [];
  const api: Api = {
    baseUrl: 'https://lnk.example',
    fetch: async (input, init) => {
      calls.push({
        url: String(input),
        method: init?.method ?? 'GET',
        headers: { ...(init?.headers as Record<string, string> | undefined) },
        body:
          typeof init?.body === 'string' ? JSON.parse(init.body) : undefined,
        credentials: init?.credentials,
      });
      const next = responses.shift();
      if (!next) {
        throw new Error('No more scripted responses.');
      }
      if (next instanceof Error) {
        throw next;
      }
      return next;
    },
  };
  return { api, calls };
}

export function json(
  status: number,
  body: unknown,
  headers: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

export const allowReview: ReviewSummary = {
  verdict: 'allow',
  reason: 'An ordinary page about annual giving.',
  suggestedAlias: null,
  flags: [],
};

export const reviewNeeded: ReviewSummary = {
  verdict: 'review',
  reason: 'The page asks for bank details.',
  suggestedAlias: null,
  flags: ['asks for payment details'],
};

export function created(overrides: Partial<CreatedLink> = {}): CreatedLink {
  return {
    code: 'bcdfg',
    shortUrl: 'https://lnk.example/bcdfg',
    status: 'live',
    creatorToken: 'token-123',
    expiresAt: null,
    review: allowReview,
    notice: null,
    ...overrides,
  };
}

export function details(overrides: Partial<LinkDetails> = {}): LinkDetails {
  return {
    code: 'bcdfg',
    shortUrl: 'https://lnk.example/bcdfg',
    url: 'https://example.org/annual-giving',
    status: 'live',
    review: reviewNeeded,
    ...overrides,
  };
}
