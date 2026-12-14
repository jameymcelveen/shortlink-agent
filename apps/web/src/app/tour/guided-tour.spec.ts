import { TestBed } from '@angular/core/testing';
import { renderApp, settle } from '../testing/render';
import { TourService } from './tour';
import { stopForUrl, TOUR_STOPS } from './tour-stops';

describe('Guided tour', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  async function openAt(url: string) {
    const app = await renderApp(url);
    const toggle = () =>
      app.element.querySelector<HTMLButtonElement>('.sla-tour-toggle');
    const panel = () => app.element.querySelector('#sla-tour-panel');
    const items = () => [
      ...app.element.querySelectorAll<HTMLElement>(
        '#sla-tour-panel sky-progress-indicator-item',
      ),
    ];
    // SKY UX numbers each step label, such as "2 - Overview".
    const labelOf = (item: Element) =>
      item
        .querySelector('.sky-progress-indicator-item-heading')
        ?.textContent?.trim()
        .replace(/^\d+ - /, '');
    const labels = () => items().map(labelOf);
    const statusOf = (title: string) =>
      items()
        .find((item) => labelOf(item) === title)
        ?.querySelector('.sky-progress-indicator-item')
        ?.className.match(/status-(\w+)/)?.[1];
    const openTour = async () => {
      toggle()?.click();
      await settle(app.fixture);
    };
    return { ...app, toggle, panel, items, labels, statusOf, openTour };
  }

  it('offers the tour under the header on a first visit', async () => {
    const { element, text, fixture, panel } = await openAt('/home');
    expect(text()).toContain('First time here? Take the guided tour');
    element
      .querySelector<HTMLButtonElement>('.sla-tour-intro-start')
      ?.click();
    await settle(fixture);
    expect(panel()).not.toBeNull();
    expect(text()).not.toContain('First time here?');
    expect(localStorage.getItem('sla-tour-intro-dismissed')).toBe('true');
  });

  it('keeps the first-visit note away once it was dismissed', async () => {
    localStorage.setItem('sla-tour-intro-dismissed', 'true');
    const { text } = await openAt('/home');
    expect(text()).not.toContain('First time here?');
  });

  it('opens from the header and lists every stop in a waterfall', async () => {
    const { toggle, panel, items, openTour } = await openAt('/home');
    expect(panel()).toBeNull();
    expect(toggle()?.getAttribute('aria-expanded')).toBe('false');
    await openTour();
    expect(toggle()?.getAttribute('aria-expanded')).toBe('true');
    expect(panel()?.querySelector('sky-progress-indicator')).not.toBeNull();
    expect(items().length).toBe(TOUR_STOPS.length);
  });

  it('checks off a stop when its page is visited', async () => {
    const { fixture, router, statusOf, openTour, text } = await openAt('/home');
    await openTour();
    expect(statusOf('Home')).toBe('complete');
    expect(statusOf('Overview')).toBe('active');
    expect(text()).toContain('1 of 13 stops seen');

    await router.navigateByUrl('/overview');
    await settle(fixture);
    expect(statusOf('Overview')).toBe('complete');
    expect(statusOf('Architecture')).toBe('active');
  });

  it('marks a stop seen out of order, then skips it', async () => {
    const { fixture, router, labels, openTour } = await openAt('/home');
    await router.navigateByUrl('/security');
    await settle(fixture);
    await openTour();
    expect(labels()).toContain('Security demos (seen)');

    const tour = TestBed.inject(TourService);
    ['overview', 'architecture', 'agent-trace'].forEach((id) =>
      tour.markSeen(id),
    );
    await settle(fixture);
    expect(tour.stops[tour.nextIndex()].id).toBe('evals');
    expect(labels()).toContain('Security demos');
  });

  it('shows why the active stop matters and takes the visitor there', async () => {
    const { fixture, router, element, openTour } = await openAt('/home');
    await openTour();
    const active = element.querySelector('[data-stop="overview"]');
    expect(active?.textContent).toContain(
      TOUR_STOPS.find((s) => s.id === 'overview')?.why,
    );
    active
      ?.querySelector<HTMLAnchorElement>('a.sky-btn-primary')
      ?.click();
    await settle(fixture);
    expect(router.url).toBe('/overview');
  });

  it('keeps progress across a reload and can start over', async () => {
    const first = await openAt('/home');
    await first.router.navigateByUrl('/evals');
    await settle(first.fixture);
    expect(JSON.parse(localStorage.getItem('sla-tour-seen') ?? '[]')).toEqual(
      ['home', 'evals'],
    );

    TestBed.resetTestingModule();
    const again = await openAt('/overview');
    await again.openTour();
    expect(again.text()).toContain('3 of 13 stops seen');

    [
      ...again.element.querySelectorAll<HTMLButtonElement>(
        '#sla-tour-panel button',
      ),
    ]
      .find((b) => b.textContent?.trim() === 'Start over')
      ?.click();
    await settle(again.fixture);
    expect(again.text()).toContain('0 of 13 stops seen');
    expect(again.statusOf('Home')).toBe('active');
  });

  it('checks off the outside stops when one of their links is opened', async () => {
    const { fixture, openTour } = await openAt('/home');
    const tour = TestBed.inject(TourService);
    TOUR_STOPS.slice(0, -1).forEach((stop) => tour.markSeen(stop.id));
    await openTour();
    const link = fixture.nativeElement.querySelector(
      '[data-stop="agent-surfaces"] .tour-links a',
    ) as HTMLAnchorElement;
    link.addEventListener('click', (event) => event.preventDefault());
    link.click();
    await settle(fixture);
    expect(tour.isDone()).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('You saw it all');
  });

  it('closes with Escape and returns focus to the toggle', async () => {
    const { fixture, panel, toggle, openTour } = await openAt('/home');
    await openTour();
    panel()?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    await settle(fixture);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(toggle());
  });

  it('matches a stop by path only', () => {
    expect(stopForUrl('/security?x=1#top')?.id).toBe('security');
    expect(stopForUrl('/how-its-built/claude-code/')?.id).toBe('claude-code');
    expect(stopForUrl('/nowhere')).toBeUndefined();
  });
});
