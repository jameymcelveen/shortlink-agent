import { TestBed } from '@angular/core/testing';
import { SkyStatusIndicatorHarness } from '@skyux/indicators/testing';
import { validateMap } from '@shortlink-agent/metro-map';
import { CreatedLinks } from '../../api/created-links';
import { renderApp, settle, TEST_API } from '../../testing/render';
import { HOW_IT_FITS_MAP } from './overview';

describe('Overview', () => {
  it('says when the API is up', async () => {
    const app = await renderApp('/overview');
    app.http.expectOne(`${TEST_API}/health`).flush('Healthy');
    await settle(app.fixture);
    const status = await app.loader.getHarness(SkyStatusIndicatorHarness);
    expect(await status.getText()).toBe('The API is up.');
  });

  it('says when the API is down', async () => {
    const app = await renderApp('/overview');
    app.http
      .expectOne(`${TEST_API}/health`)
      .flush('Unhealthy', { status: 503, statusText: 'Service Unavailable' });
    await settle(app.fixture);
    const status = await app.loader.getHarness(SkyStatusIndicatorHarness);
    expect(await status.getText()).toContain('not answering');
  });

  it('lists the links made in this session', async () => {
    const app = await renderApp('/home');
    TestBed.inject(CreatedLinks).add({
      code: 'BCDFGHJ',
      shortUrl: 'https://lnk.test/BCDFGHJ',
    });
    await app.router.navigateByUrl('/overview');
    await settle(app.fixture);
    const link = app.element.querySelector<HTMLAnchorElement>(
      'a[href="https://lnk.test/BCDFGHJ"]',
    );
    expect(link?.rel).toContain('noopener');
  });

  it('lists links waiting for a person under Needs attention', async () => {
    const app = await renderApp('/home');
    TestBed.inject(CreatedLinks).add({
      code: 'CDFGHJK',
      shortUrl: 'https://lnk.test/CDFGHJK',
      status: 'pending',
      creatorToken: 'token',
    });
    await app.router.navigateByUrl('/overview');
    await settle(app.fixture);
    expect(app.text()).toContain('Review it on Agent trace');
    expect(app.text()).not.toContain('Nothing waits for you');
  });

  it('offers the common actions, each with its art and a link', async () => {
    const app = await renderApp('/overview');
    const actions = Array.from(
      app.element.querySelectorAll<HTMLAnchorElement>('a.sla-action'),
    );
    expect(actions.every((a) => a.querySelector('sla-iso-art img'))).toBe(true);
    expect(actions.map((a) => a.getAttribute('href'))).toEqual([
      '/home',
      '/agent-trace',
      '/security',
      '/architecture',
    ]);
    const headers = actions.map((a) =>
      a.querySelector('.sla-action-title')?.textContent?.trim(),
    );
    expect(headers).toEqual([
      'Shorten a link',
      'Ask the agent',
      'Run a security demo',
      'Start the tour',
    ]);
  });

  it('ships a How it fits together map file with no mistakes', () => {
    expect(validateMap(HOW_IT_FITS_MAP)).toEqual([]);
  });

  it('shows How it fits together as a metro map in its own box', async () => {
    const app = await renderApp('/overview');
    await settle(app.fixture);
    const map = app.element.querySelector('sla-metro-map.sla-overview-map');
    expect(map?.closest('sky-box')?.textContent).toContain(
      'How it fits together',
    );
    const labels = [...(map?.querySelectorAll('.mm-label') ?? [])].map((l) =>
      l.textContent?.trim(),
    );
    expect(labels).toHaveLength(HOW_IT_FITS_MAP.stations.length);
    expect(labels).toEqual(
      expect.arrayContaining(['URL guard', 'Cosmos DB', 'Human gate']),
    );
  });
});
