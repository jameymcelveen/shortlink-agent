import {
  decodeHeader,
  DEMO_WALLET,
  demoPayment,
  describePrice,
  encodeHeader,
  PaymentRequired,
  randomHex,
} from './x402';

const challenge: PaymentRequired = {
  x402Version: 2,
  error: 'PAYMENT-SIGNATURE header is required',
  resource: {
    url: 'https://lnk.test/x402/links',
    description: 'One short link',
    mimeType: 'application/json',
  },
  accepts: [
    {
      scheme: 'exact',
      network: 'eip155:84532',
      amount: '1000',
      asset: '0x036CbD53842c5426634e7929541eC2318f3dCF7e',
      payTo: '0x0000000000000000000000000000000000000402',
      maxTimeoutSeconds: 60,
      extra: { name: 'USDC', version: '2' },
    },
  ],
};

describe('x402', () => {
  it('reads a header back the way it was written', () => {
    expect(decodeHeader(encodeHeader(challenge))).toEqual(challenge);
  });

  it('reads anything that is not base64 JSON as nothing', () => {
    expect(decodeHeader('not base64!')).toBeNull();
    expect(decodeHeader(btoa('not json'))).toBeNull();
    expect(decodeHeader(null)).toBeNull();
  });

  it('describes the price in plain words', () => {
    expect(describePrice(challenge.accepts[0]!)).toBe(
      '0.001 USDC on Base Sepolia testnet',
    );
  });

  it('makes random hex of the asked length', () => {
    expect(randomHex(32)).toMatch(/^0x[0-9a-f]{64}$/);
  });

  it('pays exactly the quoted amount to the quoted payee', () => {
    const header = demoPayment(
      challenge,
      1_000_000,
      (bytes) => `0x${'ab'.repeat(bytes)}`,
    );
    const payment = decodeHeader<{
      x402Version: number;
      accepted: unknown;
      payload: {
        signature: string;
        authorization: Record<string, string>;
      };
    }>(header);

    expect(payment?.x402Version).toBe(2);
    expect(payment?.accepted).toEqual(challenge.accepts[0]);
    expect(payment?.payload.signature).toHaveLength(132);
    expect(payment?.payload.authorization).toEqual({
      from: DEMO_WALLET,
      to: '0x0000000000000000000000000000000000000402',
      value: '1000',
      validAfter: '999400',
      validBefore: '1000060',
      nonce: `0x${'ab'.repeat(32)}`,
    });
  });
});
