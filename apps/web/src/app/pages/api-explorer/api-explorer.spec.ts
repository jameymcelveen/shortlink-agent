import { TestBed } from '@angular/core/testing';
import { CreatedLinks } from '../../api/created-links';
import { OpenApiDocument } from '../../api/openapi';
import { renderApp, settle, TEST_API } from '../../testing/render';
import { decodeHeader, encodeHeader, PAYMENT_SIGNATURE } from '../../api/x402';
import { EXAMPLE_URL } from './api-explorer';

const document: OpenApiDocument = {
  paths: {
    '/links': {
      post: {
        tags: ['Links'],
        summary: 'Create a short link',
        requestBody: {
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CreateLinkRequest' },
            },
          },
        },
      },
    },
    '/{code}': {
      get: {
        tags: ['Links'],
        summary: 'Redirect to the original address',
        parameters: [{ name: 'code', in: 'path' }],
      },
    },
    '/x402/links': {
      post: {
        tags: ['Payments'],
        summary: 'Create a short link, paid per call with x402 (testnet)',
        requestBody: {
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CreateLinkRequest' },
            },
          },
        },
      },
    },
    '/agent/status': {
      get: { tags: ['Agent'], summary: 'Agent status' },
    },
  },
  components: {
    schemas: {
      CreateLinkRequest: {
        type: 'object',
        required: ['url'],
        properties: {
          url: { type: ['null', 'string'] },
          review: { type: 'boolean' },
        },
      },
    },
  },
};

/** Finds a button by its text or fails the test. */
function button(root: HTMLElement, text: string): HTMLButtonElement {
  const found = Array.from(root.querySelectorAll('button')).find((b) =>
    b.textContent?.includes(text),
  );
  if (!found) {
    throw new Error(`No button says ${text}`);
  }
  return found;
}

async function openExplorer() {
  const app = await renderApp('/api-explorer');
  app.http.expectOne(`${TEST_API}/openapi/v1.json`).flush(document);
  await settle(app.fixture);
  return app;
}

describe('API explorer', () => {
  it('lists every endpoint from the live document, grouped by tag', async () => {
    const app = await openExplorer();
    const text = app.text();
    expect(text).toContain('Links');
    expect(text).toContain('Agent');
    expect(text).toContain('/agent/status');
    expect(text).toContain('Start by shortening a link');
  });

  it('sends the example request and shows the response and curl', async () => {
    const app = await openExplorer();
    button(app.element, 'Start by shortening a link').click();
    await settle(app.fixture);

    expect(app.text()).toContain(`curl -i -X POST`);
    expect(app.text()).toContain(EXAMPLE_URL);

    button(app.element, 'Send').click();
    const request = app.http.expectOne(`${TEST_API}/links`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ url: EXAMPLE_URL, review: false });
    request.flush(
      { code: 'BCDFGHJ', shortUrl: 'https://lnk.test/BCDFGHJ' },
      { status: 201, statusText: 'Created' },
    );
    await settle(app.fixture);

    expect(app.text()).toContain('201 Created');
    expect(app.text()).toContain('"code": "BCDFGHJ"');
    expect(TestBed.inject(CreatedLinks).links()[0]?.code).toBe('BCDFGHJ');
  });

  it('shows a refusal as a response, not an error', async () => {
    const app = await openExplorer();
    button(app.element, '/agent/status').click();
    await settle(app.fixture);
    button(app.element, 'Send').click();
    app.http
      .expectOne(`${TEST_API}/agent/status`)
      .flush('{"detail":"Too many requests"}', {
        status: 429,
        statusText: 'Too Many Requests',
      });
    await settle(app.fixture);

    expect(app.text()).toContain('429 Too Many Requests');
    expect(app.text()).toContain('"detail": "Too many requests"');
  });

  it('opens the redirect in a new tab with the newest link', async () => {
    const app = await renderApp('/home');
    TestBed.inject(CreatedLinks).add({
      code: 'BCDFGHJ',
      shortUrl: 'https://lnk.test/BCDFGHJ',
    });
    await app.router.navigateByUrl('/api-explorer');
    await settle(app.fixture);
    app.http.expectOne(`${TEST_API}/openapi/v1.json`).flush(document);
    await settle(app.fixture);

    button(app.element, '/{code}').click();
    await settle(app.fixture);

    const link =
      app.element.querySelector<HTMLAnchorElement>('main a[target="_blank"]');
    expect(link?.href).toBe(`${TEST_API}/BCDFGHJ`);
  });

  it('pays an x402 challenge with the demo wallet and retries', async () => {
    const app = await openExplorer();
    button(app.element, '/x402/links').click();
    await settle(app.fixture);
    button(app.element, 'Send').click();
    const challenge = {
      x402Version: 2,
      error: 'PAYMENT-SIGNATURE header is required',
      resource: {
        url: `${TEST_API}/x402/links`,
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
    app.http
      .expectOne(`${TEST_API}/x402/links`)
      .flush('{"detail":"This endpoint is paid."}', {
        status: 402,
        statusText: 'Payment Required',
        headers: { 'PAYMENT-REQUIRED': encodeHeader(challenge) },
      });
    await settle(app.fixture);

    expect(app.text()).toContain('402 Payment Required');
    expect(app.text()).toContain('0.001 USDC on Base Sepolia testnet');

    button(app.element, 'Pay with the demo wallet and retry').click();
    const paid = app.http.expectOne(`${TEST_API}/x402/links`);
    const payment = decodeHeader<{ accepted: unknown }>(
      paid.request.headers.get(PAYMENT_SIGNATURE),
    );
    expect(payment?.accepted).toEqual(challenge.accepts[0]);
    paid.flush(
      { code: 'BCDFGHK', shortUrl: 'https://lnk.test/BCDFGHK' },
      {
        status: 201,
        statusText: 'Created',
        headers: {
          'PAYMENT-RESPONSE': encodeHeader({
            success: true,
            transaction: 'simulated:0x01',
            network: 'eip155:84532',
            payer: '0x000000000000000000000000000000000000dE40',
          }),
        },
      },
    );
    await settle(app.fixture);

    expect(app.text()).toContain('201 Created');
    expect(app.text()).toContain('Transaction simulated:0x01');
    expect(TestBed.inject(CreatedLinks).links()[0]?.code).toBe('BCDFGHK');
  });
});
