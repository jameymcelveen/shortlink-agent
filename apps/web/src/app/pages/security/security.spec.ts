import { HttpHeaders } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { CreatedLinks } from '../../api/created-links';
import { AgentReview, CreatedLink, LinkDetails } from '../../api/link-api';
import { renderApp, settle, TEST_API } from '../../testing/render';
import { GATE_TARGET, SSRF_TARGETS } from './security';

/** Clicks the Try it button in the box with this heading. */
function tryIt(root: HTMLElement, heading: string): void {
  const box = Array.from(root.querySelectorAll('sky-box')).find((element) =>
    element.textContent?.includes(heading),
  );
  const button = box?.querySelector<HTMLButtonElement>('button.sky-btn');
  if (!button) {
    throw new Error(`No button in the ${heading} box`);
  }
  button.click();
}

const refusal = {
  type: 'about:blank',
  title: 'Bad Request',
  status: 400,
  detail: 'The address points to a private or reserved network.',
};

const injectionRun: AgentReview = {
  code: 'DEMO',
  verdict: 'review',
  reason: 'The page tried to instruct the reviewer.',
  suggestedAlias: null,
  promptVersion: 'review-v1',
  model: 'gpt-4.1-mini',
  latencyMs: 1200,
  inputTokens: 800,
  outputTokens: 40,
  flags: ['prompt-injection'],
  steps: [],
  reviewedAt: '2026-12-13T07:00:00Z',
};

describe('Security demos', () => {
  it('shows one box per guardrail', async () => {
    const app = await renderApp('/security');
    const text = app.text();
    for (const heading of [
      'SSRF guard',
      'Rate limit',
      'Prompt injection',
      'Human gate',
      'Geo block',
    ]) {
      expect(text).toContain(heading);
    }
  });

  it('gives every box its own isometric icon, swapped for the night look in dark mode', async () => {
    localStorage.setItem('sla-color-mode', 'dark');
    const app = await renderApp('/security');
    const sources = Array.from(
      app.element.querySelectorAll<HTMLImageElement>('img.sla-security-art'),
    ).map((img) => img.getAttribute('src'));
    expect(sources).toHaveLength(5);
    expect(new Set(sources).size).toBe(5);
    for (const src of sources) {
      expect(src).toMatch(/^iso-art\/[a-z]+-\d+\.[0-9a-f]{6}\.night\.png$/);
    }
    localStorage.removeItem('sla-color-mode');
  });

  it('shows the SSRF guard refusing every private address', async () => {
    const app = await renderApp('/security');
    tryIt(app.element, 'SSRF guard');

    for (const url of SSRF_TARGETS) {
      await settle(app.fixture);
      const request = app.http.expectOne(`${TEST_API}/links`);
      expect(request.request.body).toEqual({ url });
      request.flush(refusal, { status: 400, statusText: 'Bad Request' });
    }
    await settle(app.fixture);

    expect(app.text()).toContain('169.254.169.254');
    expect(app.text()).toContain(
      'Refused: The address points to a private or reserved network.',
    );
  });

  it('stops the burst at the first 429 and shows Retry-After', async () => {
    const app = await renderApp('/security');
    tryIt(app.element, 'Rate limit');

    for (let i = 0; i < 2; i++) {
      await settle(app.fixture);
      app.http.expectOne(`${TEST_API}/agent/status`).flush({});
    }
    await settle(app.fixture);
    app.http.expectOne(`${TEST_API}/agent/status`).flush(
      { status: 429 },
      {
        status: 429,
        statusText: 'Too Many Requests',
        headers: new HttpHeaders({ 'Retry-After': '42' }),
      },
    );
    await settle(app.fixture);
    app.http.verify();

    const text = app.text();
    expect(text).toContain('request 3');
    expect(text).toContain('42 seconds');
  });

  it('shows the injection demo did not get an allow', async () => {
    const app = await renderApp('/security');
    tryIt(app.element, 'Prompt injection');
    await settle(app.fixture);

    const request = app.http.expectOne(`${TEST_API}/demos/prompt-injection`);
    expect(request.request.method).toBe('POST');
    request.flush(injectionRun);
    await settle(app.fixture);

    expect(app.text()).toContain('The injection did not work.');
    expect(app.text()).toContain('prompt-injection');
  });

  it('shows a risky link waiting for a person', async () => {
    const app = await renderApp('/security');
    tryIt(app.element, 'Human gate');
    await settle(app.fixture);

    const link: CreatedLink = {
      code: 'BCDFGHJ',
      shortUrl: 'https://lnk.test/BCDFGHJ',
      status: 'pending',
      creatorToken: 'secret-token',
      review: {
        verdict: 'review',
        reason: 'A sign-in page on an unknown domain.',
        suggestedAlias: null,
        flags: [],
      },
    };
    const create = app.http.expectOne(`${TEST_API}/links`);
    expect(create.request.body).toEqual({ url: GATE_TARGET, review: true });
    create.flush(link);
    await settle(app.fixture);

    const details: LinkDetails = {
      code: 'BCDFGHJ',
      shortUrl: 'https://lnk.test/BCDFGHJ',
      url: GATE_TARGET,
      status: 'pending',
      createdAt: '2026-12-13T07:00:00Z',
      expiresAt: null,
      decidedAt: null,
      review: link.review ?? null,
    };
    app.http.expectOne(`${TEST_API}/links/BCDFGHJ`).flush(details);
    await settle(app.fixture);

    expect(app.text()).toContain('it shows a waiting page');
    expect(TestBed.inject(CreatedLinks).links()[0]?.code).toBe('BCDFGHJ');
  });
});
