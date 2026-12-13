import { TestBed } from '@angular/core/testing';
import { CreatedLinks } from '../../api/created-links';
import { OpenApiDocument } from '../../api/openapi';
import { renderApp, settle, TEST_API } from '../../testing/render';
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
      app.element.querySelector<HTMLAnchorElement>('a[target="_blank"]');
    expect(link?.href).toBe(`${TEST_API}/BCDFGHJ`);
  });
});
