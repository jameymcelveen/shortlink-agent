import { TestBed } from '@angular/core/testing';
import { renderApp, settle } from '../testing/render';
import {
  CUSTOM_COLOR,
  CUSTOM_ENTRIES,
  SKY_ENTRIES,
  XRAY_ENTRIES,
} from './xray-catalog';
import { countFindings, scanPage, XrayService } from './xray';

describe('X-ray view', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  async function openAt(url: string) {
    const app = await renderApp(url);
    const toggle = () =>
      app.element.querySelector<HTMLButtonElement>('.sla-xray-toggle');
    const panel = () => app.element.querySelector('#sla-xray-panel');
    const openXray = async () => {
      toggle()?.click();
      await settle(app.fixture);
      TestBed.inject(XrayService).refresh();
      await settle(app.fixture);
    };
    return { ...app, toggle, panel, openXray };
  }

  it('gives every SKY UX entry a package and docs link, and custom ones a reason', () => {
    for (const entry of SKY_ENTRIES) {
      expect(entry.packageName).toMatch(/^@skyux\//);
      expect(entry.docsUrl).toMatch(
        /^https:\/\/developer\.blackbaud\.com\/skyux\/components\//,
      );
      expect(entry.color).not.toBe(CUSTOM_COLOR);
    }
    for (const entry of CUSTOM_ENTRIES) {
      expect(entry.why).toBeTruthy();
      expect(entry.color).toBe(CUSTOM_COLOR);
    }
    const ids = XRAY_ENTRIES.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('finds components, skips ignored parts and counts SKY UX first', () => {
    const root = document.createElement('div');
    root.innerHTML = `
      <sky-alert></sky-alert>
      <button class="sky-btn"></button>
      <button class="sky-btn"></button>
      <nav class="sla-nav"></nav>
      <div data-xray-ignore><button class="sky-btn"></button></div>
    `;
    const counts = countFindings(scanPage(root)).map(
      (row) => `${row.entry.name} ${row.count}`,
    );
    expect(counts).toEqual(['Button 2', 'Alert 1', 'Header nav 1']);
  });

  it('is announced in the first-visit note beside the guided tour', async () => {
    const { text } = await openAt('/home');
    expect(text()).toContain('the X-ray button beside it outlines every SKY UX');
  });

  it('opens the Built with panel and outlines the page from the header', async () => {
    const { element, toggle, panel, openXray } = await openAt('/security');
    expect(panel()).toBeNull();
    expect(toggle()?.getAttribute('aria-expanded')).toBe('false');

    await openXray();

    expect(toggle()?.getAttribute('aria-expanded')).toBe('true');
    expect(panel()?.textContent).toContain('SKY UX components');
    const names = [...element.querySelectorAll('#sla-xray-panel .bw-name a')].map(
      (link) => link.textContent?.trim(),
    );
    expect(names).toContain('Box');
    expect(names).toContain('Button');
    expect(panel()?.textContent).toContain('Header nav');
    expect(panel()?.textContent).toContain('@skyux/layout');
    expect(panel()?.textContent).toMatch(/\d+% SKY UX/);
    expect(element.querySelector('sla-xray-overlay')).not.toBeNull();
  });

  it('pins outlines in the sticky header to the window, not the page', async () => {
    const { element, fixture, openXray } = await openAt('/security');
    expect(element.querySelector('.sla-header')?.hasAttribute('data-xray-pinned')).toBe(true);
    // jsdom has no layout, so give every element a size and scroll the page.
    const rect = vi
      .spyOn(Element.prototype, 'getBoundingClientRect')
      .mockReturnValue(new DOMRect(20, 10, 40, 40));
    const scroll = vi.spyOn(window, 'scrollY', 'get').mockReturnValue(500);
    try {
      await openXray();
      const xray = TestBed.inject(XrayService);
      const nav = xray.boxes().find((box) => box.entry.id === 'header-nav');
      expect(nav).toMatchObject({ pinned: true, top: 10 });
      const box = xray.boxes().find((b) => b.entry.id === 'box');
      expect(box).toMatchObject({ pinned: false, top: 510 });
      await settle(fixture);
      const layers = element.querySelectorAll('sla-xray-overlay .sla-xray-layer');
      expect(layers[1].classList).toContain('sla-xray-layer-pinned');
      expect(layers[1].querySelectorAll('.sla-xray-box').length).toBe(
        xray.pinnedBoxes().length,
      );
    } finally {
      rect.mockRestore();
      scroll.mockRestore();
    }
  });

  it('pushes the page over while its panel is open', async () => {
    const { element, fixture, openXray } = await openAt('/home');
    const shell = () => element.querySelector('sla-shell');
    expect(shell()?.classList).not.toContain('sla-has-panel');
    await openXray();
    expect(shell()?.classList).toContain('sla-has-panel');
    element
      .querySelector<HTMLButtonElement>('#sla-xray-panel .sla-side-panel-close')
      ?.click();
    await settle(fixture);
    expect(shell()?.classList).not.toContain('sla-has-panel');
  });

  it('keeps only one panel open at a time', async () => {
    const { element, fixture, openXray } = await openAt('/home');
    await openXray();
    element.querySelector<HTMLButtonElement>('.sla-tour-toggle')?.click();
    await settle(fixture);
    expect(element.querySelector('#sla-tour-panel')).not.toBeNull();
    expect(element.querySelector('#sla-xray-panel')).toBeNull();
    expect(element.querySelector('sla-xray-overlay')).toBeNull();
  });

  it('turns off from the close button and gives focus back', async () => {
    const { element, fixture, toggle, panel, openXray } = await openAt('/home');
    await openXray();
    element
      .querySelector<HTMLButtonElement>('#sla-xray-panel .sla-side-panel-close')
      ?.click();
    await settle(fixture);
    expect(panel()).toBeNull();
    expect(TestBed.inject(XrayService).isOpen()).toBe(false);
    expect(document.activeElement).toBe(toggle());
  });
});
