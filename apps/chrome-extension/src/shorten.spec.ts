import { describe, expect, it } from 'vitest';
import {
  createShortLink,
  creatorTokenHeader,
  decide,
  isShortenable,
} from './shorten.js';
import { created, details, fakeApi, json } from './testing/fake-api.js';

describe('isShortenable', () => {
  it.each(['https://example.org/annual-giving', 'http://localhost:4200/'])(
    'accepts the web page %s',
    (url) => {
      expect(isShortenable(url)).toBe(true);
    },
  );

  it.each([
    undefined,
    '',
    'chrome://settings',
    'chrome-extension://abc/popup.html',
    'file:///tmp/a.html',
    'not a url',
  ])('refuses %s', (url) => {
    expect(isShortenable(url)).toBe(false);
  });
});

describe('createShortLink', () => {
  it('asks the agent to review the page and sends no cookies', async () => {
    const { api, calls } = fakeApi(json(201, created()));

    const outcome = await createShortLink(
      api,
      'https://example.org/annual-giving',
    );

    expect(outcome).toEqual({ kind: 'ok', value: created() });
    expect(calls).toEqual([
      {
        url: 'https://lnk.example/links',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: { url: 'https://example.org/annual-giving', review: true },
        credentials: 'omit',
      },
    ]);
  });

  it('passes on the problem detail when the API refuses the address', async () => {
    const { api } = fakeApi(
      json(400, {
        title: 'Bad Request',
        detail: 'Addresses on private networks are not allowed.',
      }),
    );

    expect(await createShortLink(api, 'http://10.0.0.1/')).toEqual({
      kind: 'refused',
      message: 'Addresses on private networks are not allowed.',
    });
  });

  it('reads Retry-After when there are too many reviews', async () => {
    const { api } = fakeApi(
      json(429, { detail: 'Too many agent reviews.' }, { 'Retry-After': '42' }),
    );

    expect(await createShortLink(api, 'https://example.org/')).toEqual({
      kind: 'rate-limited',
      message: 'Too many agent reviews.',
      retryAfterSeconds: 42,
    });
  });

  it('says so plainly when the response is not a problem document', async () => {
    const { api } = fakeApi(new Response('Bad gateway', { status: 502 }));

    expect(await createShortLink(api, 'https://example.org/')).toEqual({
      kind: 'refused',
      message: 'The short link service answered 502.',
    });
  });

  it('reports a network failure as unreachable', async () => {
    const { api } = fakeApi(new TypeError('Failed to fetch'));

    expect((await createShortLink(api, 'https://example.org/')).kind).toBe(
      'unreachable',
    );
  });
});

describe('decide', () => {
  it('approves with the creator token', async () => {
    const { api, calls } = fakeApi(json(200, details()));

    const outcome = await decide(api, 'bcdfg', 'token-123', true);

    expect(outcome).toEqual({ kind: 'ok', value: details() });
    expect(calls[0]?.url).toBe('https://lnk.example/links/bcdfg/approve');
    expect(calls[0]?.method).toBe('POST');
    expect(calls[0]?.headers).toEqual({ [creatorTokenHeader]: 'token-123' });
  });

  it('rejects at the reject endpoint and escapes the code', async () => {
    const { api, calls } = fakeApi(json(200, details({ status: 'rejected' })));

    await decide(api, 'a/b', 'token-123', false);

    expect(calls[0]?.url).toBe('https://lnk.example/links/a%2Fb/reject');
  });
});
