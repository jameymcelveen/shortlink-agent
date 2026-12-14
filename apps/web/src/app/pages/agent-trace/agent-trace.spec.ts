import { TestBed } from '@angular/core/testing';
import { SkyStatusIndicatorHarness } from '@skyux/indicators/testing';
import { CreatedLinks } from '../../api/created-links';
import { AgentReview, CreatedLink } from '../../api/link-api';
import { LIVE_LOG_LINK } from '../../live-log/live-log-link';
import { renderApp, settle, TEST_API } from '../../testing/render';

const pending: CreatedLink = {
  code: 'BCDFGHJ',
  shortUrl: 'https://lnk.test/BCDFGHJ',
  status: 'pending',
  creatorToken: 'secret-token',
  review: {
    verdict: 'review',
    reason: 'A sign-in page on an unknown domain.',
    suggestedAlias: null,
    flags: ['prompt-injection'],
  },
};

const run: AgentReview = {
  code: 'BCDFGHJ',
  verdict: 'review',
  reason: 'A sign-in page on an unknown domain.',
  suggestedAlias: null,
  promptVersion: 'review-v1',
  model: 'gpt-4.1-mini',
  latencyMs: 1830,
  inputTokens: 900,
  outputTokens: 60,
  flags: ['prompt-injection'],
  steps: [
    {
      number: 1,
      kind: 'model',
      title: 'Model asks for fetch_page_summary',
      detail: 'fetch_page_summary({"url":"https://example.test/login"})',
      elapsedMs: 700,
      inputTokens: 400,
      outputTokens: 20,
    },
    {
      number: 2,
      kind: 'tool',
      title: 'fetch_page_summary read example.test',
      detail: '{"status":"fetched"}',
      elapsedMs: 1100,
      inputTokens: null,
      outputTokens: null,
    },
    {
      number: 3,
      kind: 'verdict',
      title: 'review',
      detail: 'A sign-in page on an unknown domain.',
      elapsedMs: 1830,
      inputTokens: null,
      outputTokens: null,
    },
  ],
  reviewedAt: '2026-12-13T07:00:00Z',
};

/** Finds an element or fails the test with a clear message. */
function find<T extends Element>(root: HTMLElement, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) {
    throw new Error(`Nothing matches ${selector}`);
  }
  return element;
}

describe('Agent trace', () => {
  it('invites a first review when there are no runs', async () => {
    const app = await renderApp('/agent-trace');
    expect(app.text()).toContain('No runs yet');
  });

  it('sends a link for review and replays its run', async () => {
    const app = await renderApp('/agent-trace');
    const input = find<HTMLInputElement>(app.element, 'input[type="url"]');
    input.value = 'https://example.test/login';
    input.dispatchEvent(new Event('input'));
    find<HTMLFormElement>(app.element, 'form').dispatchEvent(
      new Event('submit'),
    );

    const create = app.http.expectOne(`${TEST_API}/links`);
    expect(create.request.body).toEqual({
      url: 'https://example.test/login',
      review: true,
    });
    create.flush(pending);
    await settle(app.fixture);
    app.http.expectOne(`${TEST_API}/links/BCDFGHJ/review`).flush(run);
    await settle(app.fixture);

    const text = app.text();
    expect(text).toContain('review-v1');
    expect(text).toContain('Model asks for fetch_page_summary');
    expect(text).toContain('fetch_page_summary read example.test');
    expect(text).toContain('The page tried to instruct the reviewer.');
  });

  it('approves a pending link with its creator token', async () => {
    const app = await renderApp('/home');
    TestBed.inject(CreatedLinks).add(pending);
    await app.router.navigateByUrl('/agent-trace');
    await settle(app.fixture);

    find<HTMLButtonElement>(app.element, '.sla-trace-run').click();
    await settle(app.fixture);
    app.http.expectOne(`${TEST_API}/links/BCDFGHJ/review`).flush(run);
    await settle(app.fixture);

    const approve = Array.from(
      app.element.querySelectorAll<HTMLButtonElement>('.sla-trace-gate button'),
    ).find((button) => button.textContent?.trim() === 'Approve');
    expect(approve).toBeDefined();
    approve?.click();
    const decision = app.http.expectOne(`${TEST_API}/links/BCDFGHJ/approve`);
    expect(decision.request.headers.get('X-Creator-Token')).toBe(
      'secret-token',
    );
    decision.flush({
      ...pending,
      url: 'https://example.test/login',
      status: 'live',
    });
    await settle(app.fixture);

    const statuses = await app.loader.getAllHarnesses(
      SkyStatusIndicatorHarness,
    );
    const texts = await Promise.all(statuses.map((s) => s.getText()));
    expect(texts).toContain('Live. It redirects.');
    expect(app.element.querySelector('.sla-trace-gate')).toBeNull();
  });

  it('puts the replay and the live log in tabs while live logs are on', async () => {
    const app = await renderApp('/agent-trace', [
      { provide: LIVE_LOG_LINK, useValue: 'https://qiklog.com/l/examplelink' },
    ]);

    const tabs = Array.from(app.element.querySelectorAll('[role="tab"]')).map(
      (tab) => tab.textContent?.trim(),
    );
    expect(tabs).toEqual(['Replay', 'Live log']);
    document.head
      .querySelectorAll('script[src*="qiklog-embed"]')
      .forEach((script) => script.remove());
  });

  it('shows only the replay tab while live logs are off', async () => {
    const app = await renderApp('/agent-trace');

    const tabs = Array.from(app.element.querySelectorAll('[role="tab"]')).map(
      (tab) => tab.textContent?.trim(),
    );
    expect(tabs).toEqual(['Replay']);
    expect(app.text()).not.toContain('streamed from QikLog');
  });
});
