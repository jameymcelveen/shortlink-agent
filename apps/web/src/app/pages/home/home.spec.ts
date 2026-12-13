import { SkyStatusIndicatorHarness } from '@skyux/indicators/testing';
import { HOME_PATH, SHOWCASE_PAGES, SOURCE_URL } from '../showcase-pages';
import { renderApp, settle, TEST_API } from '../../testing/render';

describe('Home', () => {
  async function shorten(url: string) {
    const app = await renderApp('/home');
    const input =
      app.element.querySelector<HTMLInputElement>('input[type="url"]');
    if (!input) {
      throw new Error('The hero card has no URL field.');
    }
    input.value = url;
    input.dispatchEvent(new Event('input'));
    app.element
      .querySelector<HTMLButtonElement>('button[type="submit"]')
      ?.click();
    await app.fixture.whenStable();
    return app;
  }

  it('has a card with art for every demo page, and a slides banner', async () => {
    const { element } = await renderApp('/home');
    const cards = Array.from(
      element.querySelectorAll<HTMLAnchorElement>('a.sla-card'),
    );
    expect(
      cards.map((c) => c.querySelector('.sla-card-title')?.textContent),
    ).toEqual(
      SHOWCASE_PAGES.filter(
        (p) => p.path !== HOME_PATH && p.path !== 'overview',
      ).map((p) => p.title),
    );
    for (const card of cards) {
      const path = card.getAttribute('href')?.slice(1);
      expect(card.querySelector('img')?.getAttribute('src')).toBe(
        `home-art/${path}.png`,
      );
    }
    expect(element.querySelector('a.sla-banner')?.getAttribute('href')).toBe(
      '/slides',
    );
  });

  it('sends the link to the review agent and opens Overview', async () => {
    const app = await shorten('https://example.org/annual-giving');

    const request = app.http.expectOne(`${TEST_API}/links`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      url: 'https://example.org/annual-giving',
      review: true,
    });
    request.flush({ code: 'BCDFGHJ', shortUrl: 'https://lnk.test/BCDFGHJ' });
    await settle(app.fixture);
    app.http.expectOne(`${TEST_API}/health`).flush('Healthy');
    await settle(app.fixture);

    expect(app.router.url).toBe('/overview');
    expect(app.text()).toContain('https://lnk.test/BCDFGHJ');
    expect(app.text()).toContain('Live');
  });

  it('shows why the API refused a link', async () => {
    const app = await shorten('http://169.254.169.254/');

    app.http
      .expectOne(`${TEST_API}/links`)
      .flush(
        { title: 'Bad Request', detail: 'That address is not public.' },
        { status: 400, statusText: 'Bad Request' },
      );
    await settle(app.fixture);

    expect(app.router.url).toBe('/home');
    const status = await app.loader.getHarness(SkyStatusIndicatorHarness);
    expect(await status.getText()).toBe('That address is not public.');
    expect(await status.getDescriptionType()).toBe('error');
  });

  it('asks for an address before calling the API', async () => {
    const app = await shorten('');
    app.http.expectNone(`${TEST_API}/links`);
    expect(app.router.url).toBe('/home');
  });

  it('links to the source from a Home card and from the header', async () => {
    const { element } = await renderApp('/home');
    const banner = element.querySelector<HTMLAnchorElement>('a.sla-source');
    expect(banner?.href).toBe(SOURCE_URL);
    expect(banner?.rel).toBe('noopener');
    const header = element.querySelector<HTMLAnchorElement>('a.sla-source-link');
    expect(header?.href).toBe(SOURCE_URL);
    expect(header?.getAttribute('aria-label')).toBe('View the source on GitHub');
  });
});
