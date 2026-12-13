import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createClient,
  decodeHeader,
  DEMO_WALLET,
  describePrice,
  encodeHeader,
  main,
  normalizeBaseUrl,
  TESTNET,
} from './shortlink.mjs';

/** A fake fetch that answers from a list of [status, body, headers] and records each request. */
function fakeFetch(answers) {
  const calls = [];
  const fetch = async (url, init) => {
    calls.push({ url, ...init, headers: { ...init.headers } });
    const [status, body, headers = {}] = answers.shift();
    return new Response(body === null ? null : JSON.stringify(body), { status, headers });
  };
  return { fetch, calls };
}

const challenge = {
  x402Version: 2,
  error: 'payment_required',
  resource: { url: 'https://api.test/x402/links', description: 'Create a short link', mimeType: 'application/json' },
  accepts: [
    {
      scheme: 'exact',
      network: TESTNET,
      amount: '1000',
      asset: '0x036CbD53842c5426634e7929541eC2318f3dCF7e',
      payTo: '0x1111111111111111111111111111111111111111',
      maxTimeoutSeconds: 120,
      extra: { name: 'USDC', version: '2' },
    },
  ],
};

describe('createClient', () => {
  it('posts the url and review flag to /links', async () => {
    const { fetch, calls } = fakeFetch([[201, { code: 'BCDFGHJ', status: 'live', creatorToken: 't' }]]);
    const client = createClient({ baseUrl: 'https://api.test/', fetch });

    const link = await client.create('https://example.org', { review: true });

    assert.equal(link.code, 'BCDFGHJ');
    assert.equal(calls[0].url, 'https://api.test/links');
    assert.equal(calls[0].method, 'POST');
    assert.deepEqual(JSON.parse(calls[0].body), { url: 'https://example.org', review: true });
  });

  it('turns a problem response into an error with the detail', async () => {
    const { fetch } = fakeFetch([[400, { title: 'Bad Request', detail: 'Only public addresses can be shortened.' }]]);
    const client = createClient({ baseUrl: 'https://api.test', fetch });

    await assert.rejects(client.create('http://127.0.0.1'), {
      name: 'ShortlinkError',
      status: 400,
      message: 'The API answered 400: Only public addresses can be shortened.',
    });
  });

  it('sends the creator token only to approve and reject', async () => {
    const { fetch, calls } = fakeFetch([[200, { code: 'BCDFGHJ', status: 'live' }]]);
    const client = createClient({ baseUrl: 'https://api.test', fetch });

    await client.decide('BCDFGHJ', 'secret-token', true);

    assert.equal(calls[0].url, 'https://api.test/links/BCDFGHJ/approve');
    assert.equal(calls[0].headers['X-Creator-Token'], 'secret-token');
  });

  it('refuses to approve without a creator token', async () => {
    const { fetch, calls } = fakeFetch([]);
    const client = createClient({ baseUrl: 'https://api.test', fetch });

    await assert.rejects(client.decide('BCDFGHJ', '', true), { name: 'UsageError', message: /creator token is needed/ });
    assert.equal(calls.length, 0);
  });

  it('refuses a code that could change the path', async () => {
    const client = createClient({ baseUrl: 'https://api.test', fetch: fakeFetch([]).fetch });

    await assert.rejects(client.status('../health'), /is not a short code/);
  });

  it('pays a testnet challenge with the demo wallet and retries once', async () => {
    const settlement = { success: true, transaction: '0xabc', network: TESTNET, payer: DEMO_WALLET };
    const { fetch, calls } = fakeFetch([
      [402, { detail: 'This endpoint is paid.' }, { 'PAYMENT-REQUIRED': encodeHeader(challenge) }],
      [201, { code: 'BCDFGHJ', status: 'live' }, { 'PAYMENT-RESPONSE': encodeHeader(settlement) }],
    ]);
    const client = createClient({ baseUrl: 'https://api.test', fetch, now: () => 1_000_000 });

    const result = await client.createPaid('https://example.org');

    assert.equal(result.price, '0.001 USDC on Base Sepolia testnet');
    assert.deepEqual(result.payment, settlement);
    assert.equal(result.link.code, 'BCDFGHJ');
    assert.equal(calls[0].headers['PAYMENT-SIGNATURE'], undefined);
    const payment = decodeHeader(calls[1].headers['PAYMENT-SIGNATURE']);
    assert.equal(payment.x402Version, 2);
    assert.deepEqual(payment.accepted, challenge.accepts[0]);
    assert.equal(payment.payload.authorization.from, DEMO_WALLET);
    assert.equal(payment.payload.authorization.to, challenge.accepts[0].payTo);
    assert.equal(payment.payload.authorization.value, '1000');
    assert.equal(payment.payload.authorization.validBefore, '1000120');
    assert.match(payment.payload.authorization.nonce, /^0x[0-9a-f]{64}$/);
  });

  it('never pays more than the demo ceiling', async () => {
    const pricey = { ...challenge, accepts: [{ ...challenge.accepts[0], amount: '10000000' }] };
    const { fetch, calls } = fakeFetch([[402, {}, { 'PAYMENT-REQUIRED': encodeHeader(pricey) }]]);
    const client = createClient({ baseUrl: 'https://api.test', fetch });

    await assert.rejects(client.createPaid('https://example.org'), /pays at most/);
    assert.equal(calls.length, 1);
  });

  it('never pays on a network that is not the testnet', async () => {
    const mainnet = { ...challenge, accepts: [{ ...challenge.accepts[0], network: 'eip155:8453' }] };
    const { fetch, calls } = fakeFetch([[402, {}, { 'PAYMENT-REQUIRED': encodeHeader(mainnet) }]]);
    const client = createClient({ baseUrl: 'https://api.test', fetch });

    await assert.rejects(client.createPaid('https://example.org'), /pays only on the testnet/);
    assert.equal(calls.length, 1);
  });
});

describe('normalizeBaseUrl', () => {
  it('allows https anywhere and http only on localhost', () => {
    assert.equal(normalizeBaseUrl('https://lnk.jamey.co/'), 'https://lnk.jamey.co');
    assert.equal(normalizeBaseUrl('http://localhost:8080'), 'http://localhost:8080');
    assert.throws(() => normalizeBaseUrl('http://lnk.jamey.co'), /https/);
    assert.throws(() => normalizeBaseUrl('lnk.jamey.co'), /absolute/);
  });
});

describe('describePrice', () => {
  it('reads USDC amounts in their smallest unit', () => {
    assert.equal(describePrice(challenge.accepts[0]), '0.001 USDC on Base Sepolia testnet');
  });
});

describe('main', () => {
  it('prints the link as JSON and exits 0', async () => {
    const lines = [];
    const { fetch, calls } = fakeFetch([[201, { code: 'BCDFGHJ', status: 'pending' }]]);

    const code = await main(['create', 'https://example.org', '--review'], {
      env: { SHORTLINK_API_URL: 'http://localhost:8080' },
      fetch,
      out: (s) => lines.push(s),
    });

    assert.equal(code, 0);
    assert.equal(JSON.parse(lines[0]).status, 'pending');
    assert.equal(calls[0].url, 'http://localhost:8080/links');
  });

  it('takes the creator token from the environment', async () => {
    const { fetch, calls } = fakeFetch([[200, { code: 'BCDFGHJ', status: 'rejected' }]]);

    const code = await main(['reject', 'BCDFGHJ'], {
      env: { SHORTLINK_CREATOR_TOKEN: 'from-env' },
      fetch,
      out: () => {},
    });

    assert.equal(code, 0);
    assert.equal(calls[0].headers['X-Creator-Token'], 'from-env');
  });

  it('prints the problem and exits 1 when the API says no', async () => {
    const lines = [];
    const { fetch } = fakeFetch([[403, { detail: 'Only the person who created this link can decide on it.' }]]);

    const code = await main(['approve', 'BCDFGHJ', '--token', 'wrong'], { env: {}, fetch, out: (s) => lines.push(s) });

    assert.equal(code, 1);
    assert.equal(JSON.parse(lines[0]).status, 403);
  });

  it('exits 2 for a bad code without calling the API', async () => {
    const errors = [];
    const { fetch, calls } = fakeFetch([]);

    const code = await main(['status', '../health'], { env: {}, fetch, err: (s) => errors.push(s) });

    assert.equal(code, 2);
    assert.equal(calls.length, 0);
    assert.match(errors[0], /not a short code/);
  });

  it('falls back to the environment when --token has no value', async () => {
    const { fetch, calls } = fakeFetch([[200, { code: 'BCDFGHJ', status: 'live' }]]);

    await main(['approve', 'BCDFGHJ', '--token'], { env: { SHORTLINK_CREATOR_TOKEN: 'from-env' }, fetch, out: () => {} });

    assert.equal(calls[0].headers['X-Creator-Token'], 'from-env');
  });

  it('reports an unreachable API and exits 1', async () => {
    const lines = [];
    const fetch = async () => {
      throw new Error('getaddrinfo ENOTFOUND');
    };

    const code = await main(['stats', 'BCDFGHJ'], { env: {}, fetch, out: (s) => lines.push(s) });

    assert.equal(code, 1);
    assert.match(JSON.parse(lines[0]).error, /Could not reach https:\/\/lnk\.jamey\.co/);
  });

  it('shows usage and exits 2 without a command', async () => {
    const errors = [];

    const code = await main([], { env: {}, err: (s) => errors.push(s) });

    assert.equal(code, 2);
    assert.match(errors[0], /Usage/);
  });
});
