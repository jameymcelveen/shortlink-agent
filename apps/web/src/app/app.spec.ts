import {
  SkyTabsetHarness,
  SkyVerticalTabsetHarness,
} from '@skyux/tabs/testing';
import { HOW_ITS_BUILT_SECTIONS, SHOWCASE_PAGES } from './pages/showcase-pages';
import { renderApp, settle } from './testing/render';

describe('App shell', () => {
  async function openAt(url: string) {
    const app = await renderApp(url);
    const tabset = await app.loader.getHarness(SkyTabsetHarness);
    return { ...app, tabset };
  }

  it('shows one tab per showcase page, in order', async () => {
    const { tabset } = await openAt('/');
    const buttons = await tabset.getTabButtonHarnesses();
    const headings = await Promise.all(buttons.map((b) => b.getTabHeading()));
    expect(headings).toEqual(SHOWCASE_PAGES.map((page) => page.title));
  });

  it('lands on Home', async () => {
    const { router, tabset, text } = await openAt('/');
    expect(router.url).toBe('/home');
    const active = await tabset.getActiveTabButton();
    expect(await active?.getTabHeading()).toBe('Home');
    expect(text()).toContain('A link shortener with a careful agent inside');
  });

  it('selects the tab that matches a deep link', async () => {
    const { tabset, text } = await openAt('/api-explorer');
    const active = await tabset.getActiveTabButton();
    expect(await active?.getTabHeading()).toBe('API explorer');
    expect(text()).toContain('Call the live API');
    expect(text()).toContain('coming in a later slice');
  });

  it('changes the URL when a tab is clicked', async () => {
    const { fixture, router, tabset, text } = await openAt('/home');
    await tabset.clickTabButton('Evals');
    await settle(fixture);
    expect(router.url).toBe('/evals');
    expect(text()).toContain('What an eval is');
  });

  it('follows a route change made outside the tabs, such as Back', async () => {
    const { fixture, router, text } = await openAt('/home');
    await router.navigateByUrl('/evals');
    await settle(fixture);
    // The tabset must not bounce the URL back to the old tab.
    expect(router.url).toBe('/evals');
    expect(text()).toContain('What an eval is');
  });

  it('sends unknown paths to Home', async () => {
    const { router } = await openAt('/no-such-page');
    expect(router.url).toBe('/home');
  });

  it('has a Present slides button that leaves the tabs', async () => {
    const { fixture, router, element } = await openAt('/home');
    const button = [...element.querySelectorAll('a')].find(
      (a) => a.textContent?.trim() === 'Present slides',
    );
    button?.click();
    await settle(fixture);
    expect(router.url).toBe('/slides');
    expect(element.querySelector('sky-tabset')).toBeNull();
    expect(element.querySelector('h1')?.textContent).toContain(
      'Agents for Good presentation',
    );
  });
});

describe("How it's built", () => {
  async function openAt(url: string) {
    const app = await renderApp(url);
    const tabs = await app.loader.getHarness(SkyVerticalTabsetHarness);
    return { ...app, tabs };
  }

  it('groups the process pages in vertical tabs', async () => {
    const { router, tabs } = await openAt('/how-its-built');
    expect(router.url).toBe('/how-its-built/workflow');
    const buttons = await tabs.getTabs();
    const headings = await Promise.all(buttons.map((b) => b.getTabHeading()));
    expect(headings).toEqual(HOW_ITS_BUILT_SECTIONS.map((s) => s.title));
    expect(await (await tabs.getActiveTab())?.getTabHeading()).toBe(
      'Dev workflow',
    );
  });

  it('gives each section its own address', async () => {
    const { fixture, router, tabs } = await openAt('/how-its-built/workflow');
    await (await tabs.getTab({ tabHeading: 'Practices and CI' })).click();
    await settle(fixture);
    expect(router.url).toBe('/how-its-built/practices');
  });

  it('keeps the old top-level links working', async () => {
    const { router, tabs } = await openAt('/claude-code');
    expect(router.url).toBe('/how-its-built/claude-code');
    expect(await (await tabs.getActiveTab())?.getTabHeading()).toBe(
      'Claude Code',
    );
  });
});
