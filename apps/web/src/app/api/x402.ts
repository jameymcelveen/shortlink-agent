/**
 * Just enough of x402 version 2 (HTTP 402 payments for agents) for the API
 * explorer to show a payment challenge and pay it with a demo wallet. The
 * API's x402 endpoint runs on a testnet with a simulated facilitator, so the
 * demo wallet signs nothing real and no money moves.
 */

export const PAYMENT_REQUIRED = 'PAYMENT-REQUIRED';
export const PAYMENT_SIGNATURE = 'PAYMENT-SIGNATURE';
export const PAYMENT_RESPONSE = 'PAYMENT-RESPONSE';

/** A made-up address for the demo wallet. It holds nothing. */
export const DEMO_WALLET = '0x000000000000000000000000000000000000dE40';

/** One way to pay, from the challenge's accepts list. */
export interface PaymentRequirements {
  readonly scheme: string;
  readonly network: string;
  readonly amount: string;
  readonly asset: string;
  readonly payTo: string;
  readonly maxTimeoutSeconds: number;
  readonly extra?: Readonly<Record<string, string>>;
}

/** The challenge in a 402's PAYMENT-REQUIRED header. */
export interface PaymentRequired {
  readonly x402Version: number;
  readonly error: string;
  readonly resource: {
    readonly url: string;
    readonly description: string;
    readonly mimeType: string;
  };
  readonly accepts: readonly PaymentRequirements[];
}

/** The result in a PAYMENT-RESPONSE header. */
export interface SettlementResponse {
  readonly success: boolean;
  readonly errorReason?: string;
  readonly transaction: string;
  readonly network: string;
  readonly payer: string;
}

const NETWORKS: Readonly<Record<string, string>> = {
  'eip155:84532': 'Base Sepolia testnet',
};

/** Reads a base64 JSON header. Anything else reads as null. */
export function decodeHeader<T>(value: string | null | undefined): T | null {
  if (!value) {
    return null;
  }
  try {
    return JSON.parse(atob(value)) as T;
  } catch {
    return null;
  }
}

export function encodeHeader(value: unknown): string {
  return btoa(JSON.stringify(value));
}

/** A plain sentence for a price, such as "0.001 USDC on Base Sepolia testnet". */
export function describePrice(requirements: PaymentRequirements): string {
  const token = requirements.extra?.['name'] ?? 'tokens';
  // USDC has 6 decimals. The demo only quotes in USDC.
  const amount = Number(requirements.amount) / 1_000_000;
  const network = NETWORKS[requirements.network] ?? requirements.network;
  return `${amount} ${token} on ${network}`;
}

/** Random bytes as 0x-prefixed lowercase hex. */
export function randomHex(bytes: number): string {
  const values = crypto.getRandomValues(new Uint8Array(bytes));
  return `0x${Array.from(values, (b) => b.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * Builds the PAYMENT-SIGNATURE header a wallet would send for the first way
 * to pay in the challenge. The signature is random bytes of the right length:
 * the simulated facilitator checks every field and the nonce, but not the
 * signature itself.
 */
export function demoPayment(
  challenge: PaymentRequired,
  nowSeconds: number,
  random: (bytes: number) => string = randomHex,
): string {
  const accepted = challenge.accepts[0];
  if (!accepted) {
    throw new Error('The challenge lists no way to pay.');
  }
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
