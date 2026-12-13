import { SkyActionButtonHarness } from '@skyux/layout/testing';
import { SkyStatusIndicatorHarness } from '@skyux/indicators/testing';
import { HOME_PATH, SHOWCASE_PAGES } from '../showcase-pages';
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

  it('has a card for every other showcase page', async () => {
    const { loader } = await renderApp('/home');
    const cards = await loader.getAllHarnesses(SkyActionButtonHarness);
    const headers = await Promise.all(cards.map((c) => c.getHeaderText()));
    expect(headers).toEqual(
      SHOWCASE_PAGES.filter((p) => p.path !== HOME_PATH).map((p) => p.title),
    );
  });

  it('shortens a link with the real API and opens Overview', async () => {
    const app = await shorten('https://example.org/annual-giving');

    const request = app.http.expectOne(`${TEST_API}/links`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      url: 'https://example.org/annual-giving',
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
});
