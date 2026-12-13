#!/usr/bin/env node
/**
 * A small client for the shortlink-agent API, made for the shortlink agent skill.
 *
 * It needs Node 18 or later and no packages. It talks only to the API named in
 * SHORTLINK_API_URL (default https://lnk.jamey.co). It never fetches the long
 * link itself: the API checks every address through its SSRF guard.
 *
 * Usage:
 *   node shortlink.mjs create <url> [--review] [--paid]
 *   node shortlink.mjs status <code>
 *   node shortlink.mjs review <code>
 *   node shortlink.mjs stats <code>
 *   node shortlink.mjs approve <code>   (creator token in SHORTLINK_CREATOR_TOKEN)
 *   node shortlink.mjs reject <code>
 *
 * Every command prints one JSON object on stdout. Exit code 0 means the API
 * said yes, 1 means it said no (the problem is printed), 2 means bad usage.
 */

import { randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';

export const DEFAULT_API_URL = 'https://lnk.jamey.co';
export const CREATOR_TOKEN_HEADER = 'X-Creator-Token';
export const PAYMENT_REQUIRED = 'PAYMENT-REQUIRED';
export const PAYMENT_SIGNATURE = 'PAYMENT-SIGNATURE';
export const PAYMENT_RESPONSE = 'PAYMENT-RESPONSE';

/** The only network the demo wallet will pay on. It is a testnet, so no real money can move. */
export const TESTNET = 'eip155:84532';

/**
 * The most the demo wallet will pay for one call, in USDC's smallest unit (0.01 USDC). The API's price is
 * 0.001 USDC, so this only stops a misconfigured or hostile server from asking for more.
 */
export const MAX_DEMO_AMOUNT = 10_000n;

/** A made-up address for the demo wallet, the same one the web app uses. It holds nothing. */
export const DEMO_WALLET = '0x000000000000000000000000000000000000dE40';

const CODE = /^[A-Za-z0-9]{1,32}$/;

export class ShortlinkError extends Error {
  /**
   * @param {string} message
   * @param {number} status HTTP status, or 0 when the request never got an answer.
   * @param {unknown} [problem] The API's problem details, when it sent some.
   */
  constructor(message, status, problem) {
    super(message);
    this.name = 'ShortlinkError';
    this.status = status;
    this.problem = problem;
  }
}

/** A mistake in how the script was called, such as a bad code or address. Exits 2. */
export class UsageError extends Error {
  /** @param {string} message */
  constructor(message) {
    super(message);
    this.name = 'UsageError';
  }
}

/**
 * Creates a client. Pass fetch and a clock in tests.
 *
 * @param {{ baseUrl?: string, fetch?: typeof fetch, now?: () => number }} [options]
 */
export function createClient(options = {}) {
  const baseUrl = normalizeBaseUrl(options.baseUrl ?? DEFAULT_API_URL);
  const doFetch = options.fetch ?? globalThis.fetch;
  const now = options.now ?? (() => Math.floor(Date.now() / 1000));

  /**
   * @param {string} method
   * @param {string} path
   * @param {{ body?: unknown, headers?: Record<string, string> }} [init]
   */
  async function send(method, path, init = {}) {
    const headers = { Accept: 'application/json', ...init.headers };
    if (init.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    let response;
    try {
      response = await doFetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: init.body === undefined ? undefined : JSON.stringify(init.body),
        redirect: 'manual',
      });
    } catch (error) {
      throw new ShortlinkError(`Could not reach ${baseUrl}: ${error instanceof Error ? error.message : String(error)}`, 0);
    }
    const text = await response.text();
    const body = text ? safeJson(text) : null;
    return { response, body };
  }

  /** @param {{ response: Response, body: unknown }} result */
  function expectOk({ response, body }) {
    if (response.ok) {
      return body;
    }
    const detail = isObject(body) && typeof body.detail === 'string' ? body.detail : response.statusText;
    throw new ShortlinkError(`The API answered ${response.status}: ${detail}`, response.status, body);
  }

  /** @param {string} code */
  function codePath(code) {
    if (!CODE.test(code)) {
      throw new UsageError(`"${code}" is not a short code.`);
    }
    return encodeURIComponent(code);
  }

  return {
    baseUrl,

    /**
     * Makes a short link. With review the agent reads the page first, and a risky link waits as pending.
     *
     * @param {string} url
     * @param {{ review?: boolean }} [options]
     */
    async create(url, { review = false } = {}) {
      return expectOk(await send('POST', '/links', { body: { url, review } }));
    },

    /**
     * Makes a short link on the x402 pay-per-call route, paying the challenge with the demo wallet.
     * Refuses to pay on any network but the testnet. The API settles only when the link goes live.
     *
     * @param {string} url
     * @param {{ review?: boolean }} [options]
     */
    async createPaid(url, { review = false } = {}) {
      const body = { url, review };
      const first = await send('POST', '/x402/links', { body });
      if (first.response.status !== 402) {
        return { price: null, payment: null, link: expectOk(first) };
      }
      const challenge = decodeHeader(first.response.headers.get(PAYMENT_REQUIRED));
      const accepted = challenge?.accepts?.[0];
      if (!accepted) {
        throw new ShortlinkError('The API asked for payment but sent no PAYMENT-REQUIRED challenge.', 402, first.body);
      }
      if (!isSmallAmount(accepted.amount)) {
        throw new ShortlinkError(
          `The API asked for ${accepted.amount} units. The demo wallet pays at most ${MAX_DEMO_AMOUNT}, so it did not pay.`,
          402,
          challenge,
        );
      }
      if (accepted.network !== TESTNET) {
        throw new ShortlinkError(
          `The API asked for payment on ${accepted.network}. The demo wallet pays only on the testnet ${TESTNET}, so it did not pay.`,
          402,
          challenge,
        );
      }
      const paid = await send('POST', '/x402/links', {
        body,
        headers: { [PAYMENT_SIGNATURE]: demoPayment(challenge, now()) },
      });
      const link = expectOk(paid);
      return {
        price: describePrice(accepted),
        payment: decodeHeader(paid.response.headers.get(PAYMENT_RESPONSE)),
        link,
      };
    },

    /** @param {string} code */
    async status(code) {
      return expectOk(await send('GET', `/links/${codePath(code)}`));
    },

    /** The agent's run on a link, step by step: verdict, reason, tool calls, model and latency. @param {string} code */
    async review(code) {
      return expectOk(await send('GET', `/links/${codePath(code)}/review`));
    },

    /** @param {string} code */
    async stats(code) {
      return expectOk(await send('GET', `/links/${codePath(code)}/stats`));
    },

    /**
     * Approves or rejects a pending link. Only the creator token from create works.
     *
     * @param {string} code
     * @param {string} creatorToken
     * @param {boolean} approve
     */
    async decide(code, creatorToken, approve) {
      if (!creatorToken) {
        throw new UsageError('A creator token is needed. Set SHORTLINK_CREATOR_TOKEN, or pass --token.');
      }
      const action = approve ? 'approve' : 'reject';
      return expectOk(
        await send('POST', `/links/${codePath(code)}/${action}`, { headers: { [CREATOR_TOKEN_HEADER]: creatorToken } }),
      );
    },
  };
}

/** @param {string} value */
export function normalizeBaseUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new UsageError(`SHORTLINK_API_URL must be an absolute address, not "${value}".`);
  }
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && isLocalHost(url.hostname))) {
    throw new UsageError('SHORTLINK_API_URL must use https, or http on localhost.');
  }
  return url.href.replace(/\/+$/, '');
}

/** @param {unknown} amount */
function isSmallAmount(amount) {
  return typeof amount === 'string' && /^[0-9]{1,30}$/.test(amount) && BigInt(amount) <= MAX_DEMO_AMOUNT;
}

/** @param {string} host */
function isLocalHost(host) {
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

/** Reads a base64 JSON header. Anything else reads as null. @param {string | null} value */
export function decodeHeader(value) {
  if (!value) {
    return null;
  }
  try {
    return JSON.parse(Buffer.from(value, 'base64').toString('utf8'));
  } catch {
    return null;
  }
}

/** @param {unknown} value */
export function encodeHeader(value) {
  return Buffer.from(JSON.stringify(value), 'utf8').toString('base64');
}

/** A plain sentence for a price, such as "0.001 USDC on Base Sepolia testnet". */
export function describePrice(requirements) {
  const token = requirements.extra?.name ?? 'tokens';
  // USDC has 6 decimals. The demo only quotes in USDC.
  const amount = Number(requirements.amount) / 1_000_000;
  const network = requirements.network === TESTNET ? 'Base Sepolia testnet' : requirements.network;
  return `${amount} ${token} on ${network}`;
}

/**
 * Builds the PAYMENT-SIGNATURE header for the first way to pay in the challenge. The signature is random
 * bytes of the right length: the API's simulated facilitator checks every field and the nonce, not the
 * signature. A real wallet would sign an EIP-3009 authorization here.
 */
export function demoPayment(challenge, nowSeconds, random = randomHex) {
  const accepted = challenge.accepts[0];
  return encodeHeader({
    x402Version: 2,
    resource: challenge.resource,
    accepted,
    payload: {
      signature: random(65),
      authorization: {
        from: DEMO_WALLET,
        to: accepted.payTo,
        value: accepted.amount,
        validAfter: String(nowSeconds - 600),
        validBefore: String(nowSeconds + accepted.maxTimeoutSeconds),
        nonce: random(32),
      },
    },
  });
}

/** @param {number} bytes */
export function randomHex(bytes) {
  return `0x${randomBytes(bytes).toString('hex')}`;
}

/** @param {string} text */
function safeJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return { detail: text.slice(0, 500) };
  }
}

/** @param {unknown} value @returns {value is Record<string, any>} */
function isObject(value) {
  return typeof value === 'object' && value !== null;
}

const USAGE = `Usage:
  shortlink.mjs create <url> [--review] [--paid]
  shortlink.mjs status <code>
  shortlink.mjs review <code>
  shortlink.mjs stats <code>
  shortlink.mjs approve <code>
  shortlink.mjs reject <code>

Environment:
  SHORTLINK_API_URL        API address (default ${DEFAULT_API_URL})
  SHORTLINK_CREATOR_TOKEN  creator token for approve and reject (--token <t> also works,
                           but a command line can show up in ps and shell history)`;

/**
 * Runs one command. Returns the exit code and writes JSON to out, errors to err.
 *
 * @param {string[]} argv
 * @param {{ env?: Record<string, string | undefined>, fetch?: typeof fetch, out?: (s: string) => void, err?: (s: string) => void }} [io]
 */
export async function main(argv, io = {}) {
  const env = io.env ?? process.env;
  const out = io.out ?? ((s) => process.stdout.write(`${s}\n`));
  const err = io.err ?? ((s) => process.stderr.write(`${s}\n`));

  const [command, target, ...rest] = argv;
  const flags = new Set(rest.filter((a) => a.startsWith('--')));
  const tokenIndex = rest.indexOf('--token');
  const token = (tokenIndex >= 0 ? rest[tokenIndex + 1] : undefined) || env.SHORTLINK_CREATOR_TOKEN;

  if (!command || command === '--help' || command === 'help' || !target) {
    err(USAGE);
    return 2;
  }

  try {
    const client = createClient({ baseUrl: env.SHORTLINK_API_URL || DEFAULT_API_URL, fetch: io.fetch });
    let result;
    switch (command) {
      case 'create':
        result = flags.has('--paid')
          ? await client.createPaid(target, { review: flags.has('--review') })
          : await client.create(target, { review: flags.has('--review') });
        break;
      case 'status':
        result = await client.status(target);
        break;
      case 'review':
        result = await client.review(target);
        break;
      case 'stats':
        result = await client.stats(target);
        break;
      case 'approve':
      case 'reject':
        result = await client.decide(target, token ?? '', command === 'approve');
        break;
      default:
        err(`Unknown command "${command}".\n\n${USAGE}`);
        return 2;
    }
    out(JSON.stringify(result, null, 2));
    return 0;
  } catch (error) {
    if (error instanceof ShortlinkError) {
      out(JSON.stringify({ error: error.message, status: error.status, problem: error.problem ?? null }, null, 2));
      return 1;
    }
    if (error instanceof UsageError) {
      err(error.message);
      return 2;
    }
    throw error;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.exitCode = await main(process.argv.slice(2));
}
