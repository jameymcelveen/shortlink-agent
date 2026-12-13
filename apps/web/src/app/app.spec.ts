import { SkyVerticalTabsetHarness } from '@skyux/tabs/testing';
import { HOW_ITS_BUILT_SECTIONS, SHOWCASE_PAGES } from './pages/showcase-pages';
import { renderApp, settle } from './testing/render';

describe('App shell', () => {
  async function openAt(url: string) {
    const app = await renderApp(url);
    const nav = app.element.querySelector('nav[aria-label="Showcase pages"]');
    const links = () => [...(nav?.querySelectorAll('a') ?? [])];
    const current = () =>
      links()
        .find((a) => a.getAttribute('aria-current') === 'page')
        ?.textContent?.trim();
    return { ...app, links, current };
  }

  it('shows one header link per showcase page, in order', async () => {
    const { links } = await openAt('/');
    expect(links().map((a) => a.textContent?.trim())).toEqual(
      SHOWCASE_PAGES.map((page) => page.title),
    );
  });

  it('lands on Home', async () => {
    const { router, current, text } = await openAt('/');
    expect(router.url).toBe('/home');
    expect(current()).toBe('Home');
    expect(text()).toContain('A link shortener with a careful agent inside');
  });

  it('marks the link that matches a deep link', async () => {
    const { current, text } = await openAt('/security');
    expect(current()).toBe('Security demos');
    expect(text()).toContain('SSRF guard');
  });

  it('changes the URL when a header link is clicked', async () => {
    const { fixture, router, links, current, text } = await openAt('/home');
    links()
      .find((a) => a.textContent?.trim() === 'Evals')
      ?.click();
    await settle(fixture);
    expect(router.url).toBe('/evals');
    expect(current()).toBe('Evals');
    expect(text()).toContain('What an eval is');
  });

  it('follows a route change made outside the header, such as Back', async () => {
    const { fixture, router, current, text } = await openAt('/home');
    await router.navigateByUrl('/evals');
    await settle(fixture);
    expect(router.url).toBe('/evals');
    expect(current()).toBe('Evals');
    expect(text()).toContain('What an eval is');
  });

  it('opens every page but Home with the sketch heading', async () => {
    const { element } = await openAt('/security');
    const heading = element.querySelector('.sla-page-heading');
    expect(heading?.querySelector('h1')?.textContent).toBe('Security demos');
    expect(heading?.textContent).toContain('Try to break it');
  });

  it('leaves the heading to the Home hero', async () => {
    const { element } = await openAt('/home');
    expect(element.querySelector('.sla-page-heading')).toBeNull();
  });

  it('sends unknown paths to Home', async () => {
    const { router } = await openAt('/no-such-page');
    expect(router.url).toBe('/home');
  });

  it('has a Present slides button that leaves the shell', async () => {
    const { fixture, router, element } = await openAt('/home');
    const button = [...element.querySelectorAll('a')].find(
      (a) => a.textContent?.trim() === 'Present slides',
    );
    button?.click();
    await settle(fixture);
    expect(router.url).toBe('/slides');
    expect(
      element.querySelector('nav[aria-label="Showcase pages"]'),
    ).toBeNull();
    expect(element.querySelector('h1')?.textContent).toContain(
      'Agents for Good presentation',
    );
  });

  it('has a dark mode button in the header that flips moon and sun', async () => {
    localStorage.setItem('sla-color-mode', 'light');
    const { fixture, element } = await openAt('/home');
    const button = element.querySelector<HTMLButtonElement>(
      'button[aria-label="Dark mode"]',
    );
    expect(button?.getAttribute('aria-pressed')).toBe('false');
    expect(button?.title).toBe('Switch to dark mode');
    button?.click();
    await settle(fixture);
    expect(button?.getAttribute('aria-pressed')).toBe('true');
    expect(button?.title).toBe('Switch to light mode');
    localStorage.clear();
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
