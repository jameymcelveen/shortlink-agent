import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  provideRouter,
  Router,
  withComponentInputBinding,
} from '@angular/router';
import { provideNoopSkyAnimations } from '@skyux/core';
import { SkyTabsetHarness } from '@skyux/tabs/testing';
import { App } from './app';
import { appRoutes } from './app.routes';
import { SHOWCASE_PAGES } from './pages/showcase-pages';

/** SKY UX tabs finish some updates in a timer, so let those run too. */
async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  await fixture.whenStable();
  await new Promise((resolve) => setTimeout(resolve));
  await fixture.whenStable();
}

describe('App shell', () => {
  async function openAt(url: string) {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter(appRoutes, withComponentInputBinding()),
        provideNoopSkyAnimations(),
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl(url);
    await settle(fixture);

    const tabset = await TestbedHarnessEnvironment.loader(fixture).getHarness(
      SkyTabsetHarness,
    );
    const element = fixture.nativeElement as HTMLElement;
    const pageText = () =>
      element.querySelector('sla-showcase-page')?.textContent ?? '';

    return { fixture, router, tabset, pageText };
  }

  it('shows one tab per showcase page, in order', async () => {
    const { tabset } = await openAt('/');
    const buttons = await tabset.getTabButtonHarnesses();
    const headings = await Promise.all(buttons.map((b) => b.getTabHeading()));
    expect(headings).toEqual(SHOWCASE_PAGES.map((page) => page.title));
  });

  it('opens the overview by default', async () => {
    const { router, tabset, pageText } = await openAt('/');
    expect(router.url).toBe('/overview');
    const active = await tabset.getActiveTabButton();
    expect(await active?.getTabHeading()).toBe('Overview');
    expect(pageText()).toContain('The link service works today');
    expect(pageText()).not.toContain('coming in a later slice');
  });

  it('selects the tab that matches a deep link', async () => {
    const { tabset, pageText } = await openAt('/security');
    const active = await tabset.getActiveTabButton();
    expect(await active?.getTabHeading()).toBe('Security demos');
    expect(pageText()).toContain('SSRF guard');
    expect(pageText()).toContain('coming in a later slice');
  });

  it('changes the URL when a tab is clicked', async () => {
    const { fixture, router, tabset, pageText } = await openAt('/');
    await tabset.clickTabButton('Evals');
    await settle(fixture);
    expect(router.url).toBe('/evals');
    expect(pageText()).toContain('pass rate');
  });

  it('follows a route change made outside the tabs, such as Back', async () => {
    const { fixture, router, pageText } = await openAt('/overview');
    await router.navigateByUrl('/evals');
    await settle(fixture);
    // The tabset must not bounce the URL back to the old tab.
    expect(router.url).toBe('/evals');
    expect(pageText()).toContain('pass rate');
  });

  it('sends unknown paths to the overview', async () => {
    const { router } = await openAt('/no-such-page');
    expect(router.url).toBe('/overview');
  });
});
