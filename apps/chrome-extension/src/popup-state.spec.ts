import { describe, expect, it } from 'vitest';
import {
  type PopupDeps,
  copyAgain,
  decidePending,
  shortenActiveTab,
} from './popup-state.js';
import {
  type Call,
  created,
  details,
  fakeApi,
  json,
  reviewNeeded,
} from './testing/fake-api.js';

function popup(tabUrl: string | undefined, ...responses: (Response | Error)[]) {
  const { api, calls } = fakeApi(...responses);
  const clipboard: string[] = [];
  const deps: PopupDeps = {
    api,
    activeTabUrl: async () => tabUrl,
    copy: async (text) => {
      clipboard.push(text);
    },
  };
  return { deps, calls: calls as Call[], clipboard };
}

describe('Feature: Shorten this page from the browser', () => {
  it('Scenario: Shorten an ordinary page', async () => {
    const { deps, calls, clipboard } = popup(
      'https://example.org/annual-giving',
      json(201, created()),
    );

    const state = await shortenActiveTab(deps);

    expect(calls[0]?.body).toEqual({
      url: 'https://example.org/annual-giving',
      review: true,
    });
    expect(state).toMatchObject({
      kind: 'live',
      shortUrl: 'https://lnk.example/bcdfg',
      copied: true,
    });
    expect(clipboard).toEqual(['https://lnk.example/bcdfg']);
  });

  it('Scenario: A risky page waits for me', async () => {
    const pendingLink = created({ status: 'pending', review: reviewNeeded });
    const { deps, calls, clipboard } = popup(
      'https://example.org/donate-now',
      json(201, pendingLink),
      json(200, details({ status: 'live' })),
    );

    const waiting = await shortenActiveTab(deps);
    expect(waiting).toEqual({ kind: 'pending', link: pendingLink });
    expect(clipboard).toEqual([]);

    const approved = await decidePending(deps, pendingLink, true);
    expect(calls[1]?.url).toBe('https://lnk.example/links/bcdfg/approve');
    expect(calls[1]?.headers).toEqual({ 'X-Creator-Token': 'token-123' });
    expect(approved).toMatchObject({ kind: 'live', copied: true });
    expect(clipboard).toEqual(['https://lnk.example/bcdfg']);
  });

  it('Scenario: I reject a risky page', async () => {
    const pendingLink = created({ status: 'pending', review: reviewNeeded });
    const { deps, calls, clipboard } = popup(
      undefined,
      json(200, details({ status: 'rejected' })),
    );

    const state = await decidePending(deps, pendingLink, false);

    expect(calls[0]?.url).toBe('https://lnk.example/links/bcdfg/reject');
    expect(state).toEqual({
      kind: 'rejected',
      shortUrl: 'https://lnk.example/bcdfg',
    });
    expect(clipboard).toEqual([]);
  });

  it('Scenario: Pages that cannot be shortened', async () => {
    const { deps, calls } = popup('chrome://settings');

    expect(await shortenActiveTab(deps)).toEqual({ kind: 'unsupported' });
    expect(calls).toEqual([]);
  });

  it('Scenario: Too many reviews', async () => {
    const { deps } = popup(
      'https://example.org/',
      json(
        429,
        { detail: 'Too many agent reviews from this address.' },
        { 'Retry-After': '30' },
      ),
    );

    expect(await shortenActiveTab(deps)).toEqual({
      kind: 'error',
      message: 'Too many reviews from your address. Try again in 30 seconds.',
    });
  });
});

describe('popup state', () => {
  it('keeps the link when the clipboard refuses, so the person can press Copy', async () => {
    const { deps } = popup('https://example.org/', json(201, created()));
    deps.copy = async () => {
      throw new Error('Document is not focused.');
    };

    const state = await shortenActiveTab(deps);
    expect(state).toMatchObject({ kind: 'live', copied: false });

    deps.copy = async () => undefined;
    if (state.kind !== 'live') {
      throw new Error('Expected a live link.');
    }
    expect(await copyAgain(deps, state)).toMatchObject({ copied: true });
  });

  it('treats a link the agent blocked outright as rejected', async () => {
    const { deps, clipboard } = popup(
      'https://example.org/',
      json(201, created({ status: 'rejected' })),
    );

    expect(await shortenActiveTab(deps)).toMatchObject({ kind: 'rejected' });
    expect(clipboard).toEqual([]);
  });

  it('passes on a refusal from the decision endpoint', async () => {
    const { deps } = popup(
      undefined,
      json(409, { detail: 'This link is not waiting for review.' }),
    );

    expect(
      await decidePending(deps, created({ status: 'pending' }), true),
    ).toEqual({
      kind: 'error',
      message: 'This link is not waiting for review.',
    });
  });
});
