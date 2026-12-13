import { TestBed } from '@angular/core/testing';
import { renderApp, settle } from '../../testing/render';
import slideArt from './slides.art.json';
import { SLIDE_COLORS, SLIDES, SlideArt, slideArtSrc } from './slides.deck';

/** Every icon the deck names, from slides, steps and cards. */
function deckArt(): SlideArt[] {
  return SLIDES.flatMap((slide) => {
    const items =
      slide.layout === 'steps'
        ? slide.steps
        : slide.layout === 'cards'
          ? slide.cards
          : [];
    return [slide.art, ...items.map((item) => item.art)].filter(
      (a): a is SlideArt => !!a,
    );
  });
}

describe('Slides', () => {
  function key(name: string) {
    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: name, bubbles: true }),
    );
  }

  it('opens on the first slide with one h1 and a dot per slide', async () => {
    const { element } = await renderApp('/slides');
    expect(element.querySelectorAll('h1')).toHaveLength(1);
    expect(element.querySelector('h1')?.textContent).toBe(SLIDES[0].title);
    const dots = element.querySelectorAll('.sla-deck-progress button');
    expect(dots).toHaveLength(SLIDES.length);
    expect(dots[0].getAttribute('aria-current')).toBe('step');
  });

  it('moves with the arrow keys, Home and End, and keeps the slide in the address', async () => {
    const { fixture, router, element } = await renderApp('/slides');
    const title = () => element.querySelector('h1')?.textContent;

    key('ArrowRight');
    await settle(fixture);
    expect(title()).toBe(SLIDES[1].title);
    expect(router.url).toBe('/slides?slide=2');

    key('ArrowLeft');
    await settle(fixture);
    expect(title()).toBe(SLIDES[0].title);

    key('End');
    await settle(fixture);
    expect(title()).toBe(SLIDES[SLIDES.length - 1].title);

    key('ArrowRight');
    await settle(fixture);
    expect(title()).toBe(SLIDES[SLIDES.length - 1].title);

    key('Home');
    await settle(fixture);
    expect(title()).toBe(SLIDES[0].title);
  });

  it('opens the slide named in the address and ignores a bad number', async () => {
    const { element } = await renderApp('/slides?slide=3');
    expect(element.querySelector('h1')?.textContent).toBe(SLIDES[2].title);
    TestBed.resetTestingModule();
    const again = await renderApp('/slides?slide=999');
    expect(again.element.querySelector('h1')?.textContent).toBe(
      SLIDES[SLIDES.length - 1].title,
    );
  });

  it('walks through how a short link works', async () => {
    const index = SLIDES.findIndex((s) => s.title === 'How a short link works');
    const { element } = await renderApp(`/slides?slide=${index + 1}`);
    const steps = [
      ...element.querySelectorAll('.sla-slide-current .sla-slide-step h3'),
    ].map((h) => h.textContent);
    for (const step of [
      'Create',
      'Store',
      'Share',
      'Click',
      'Redirect',
      'Count',
    ]) {
      expect(steps).toContain(step);
    }
  });

  it('shows presenter notes with N or the Notes button', async () => {
    const { fixture, element } = await renderApp('/slides');
    const deck = element.querySelector('.sla-deck');
    expect(deck?.classList).not.toContain('sla-deck-notes');
    key('n');
    await settle(fixture);
    expect(deck?.classList).toContain('sla-deck-notes');
    const button = [...element.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === 'Notes',
    );
    expect(button?.getAttribute('aria-pressed')).toBe('true');
    button?.click();
    await settle(fixture);
    expect(deck?.classList).not.toContain('sla-deck-notes');
  });

  it('shows the live metro map on the architecture slide', async () => {
    const index = SLIDES.findIndex((s) => s.layout === 'map');
    const { element } = await renderApp(`/slides?slide=${index + 1}`);
    expect(
      element.querySelector('.sla-slide-current sla-metro-map'),
    ).not.toBeNull();
  });

  it('names only icons that the render script is told to draw', () => {
    for (const art of deckArt()) {
      expect(slideArt).toContainEqual({
        id: art.id,
        color: SLIDE_COLORS[art.color],
      });
    }
  });

  it('swaps every icon for its night look in dark mode', async () => {
    localStorage.setItem('sla-color-mode', 'dark');
    const { element } = await renderApp('/slides');
    const img = element.querySelector<HTMLImageElement>(
      '.sla-slide-current .sla-slide-art',
    );
    const first = SLIDES[0].art;
    expect(first).toBeDefined();
    if (first) {
      expect(img?.getAttribute('src')).toBe(slideArtSrc(first, 'night'));
    }
    localStorage.removeItem('sla-color-mode');
  });
});
