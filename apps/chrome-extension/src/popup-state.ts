import {
  type Api,
  type CreatedLink,
  type Failure,
  type ReviewSummary,
  createShortLink,
  decide,
  isShortenable,
} from './shorten.js';

/** Everything the popup can show. The view draws one of these and nothing else. */
export type PopupState =
  | { kind: 'working'; message: string }
  | { kind: 'unsupported' }
  | {
      kind: 'live';
      shortUrl: string;
      copied: boolean;
      review: ReviewSummary | null;
    }
  | { kind: 'pending'; link: CreatedLink }
  | { kind: 'rejected'; shortUrl: string }
  | { kind: 'error'; message: string };

/** What the popup needs from the browser. Tests pass fakes. */
export interface PopupDeps {
  api: Api;
  activeTabUrl(): Promise<string | undefined>;
  copy(text: string): Promise<void>;
}

/** Shortens the active tab. A live link is copied straight away; a pending one waits for the person. */
export async function shortenActiveTab(deps: PopupDeps): Promise<PopupState> {
  const url = await deps.activeTabUrl();
  if (!isShortenable(url)) {
    return { kind: 'unsupported' };
  }

  const outcome = await createShortLink(deps.api, url);
  if (outcome.kind !== 'ok') {
    return failed(outcome);
  }

  const link = outcome.value;
  switch (link.status) {
    case 'live':
      return {
        kind: 'live',
        shortUrl: link.shortUrl,
        copied: await tryCopy(deps, link.shortUrl),
        review: link.review,
      };
    case 'pending':
      return { kind: 'pending', link };
    case 'rejected':
      return { kind: 'rejected', shortUrl: link.shortUrl };
  }
}

/** The person's decision on a pending link. Only an approved, live link reaches the clipboard. */
export async function decidePending(
  deps: PopupDeps,
  link: CreatedLink,
  approve: boolean,
): Promise<PopupState> {
  const outcome = await decide(deps.api, link.code, link.creatorToken, approve);
  if (outcome.kind !== 'ok') {
    return failed(outcome);
  }

  const details = outcome.value;
  if (details.status === 'live') {
    return {
      kind: 'live',
      shortUrl: details.shortUrl,
      copied: await tryCopy(deps, details.shortUrl),
      review: details.review,
    };
  }
  return { kind: 'rejected', shortUrl: details.shortUrl };
}

/** Copies again after the person presses Copy, for when the first copy was refused. */
export async function copyAgain(
  deps: PopupDeps,
  state: Extract<PopupState, { kind: 'live' }>,
): Promise<PopupState> {
  return { ...state, copied: await tryCopy(deps, state.shortUrl) };
}

async function tryCopy(deps: PopupDeps, text: string): Promise<boolean> {
  try {
    await deps.copy(text);
    return true;
  } catch {
    return false;
  }
}

function failed(failure: Failure): PopupState {
  if (failure.kind === 'rate-limited' && failure.retryAfterSeconds !== null) {
    const unit = failure.retryAfterSeconds === 1 ? 'second' : 'seconds';
    return {
      kind: 'error',
      message: `Too many reviews from your address. Try again in ${failure.retryAfterSeconds} ${unit}.`,
    };
  }
  return { kind: 'error', message: failure.message };
}
