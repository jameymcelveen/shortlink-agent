import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideMetroIcons } from '../icon-registry';
import { MetroMap } from '../metro-map.model';
import { MetroMapComponent } from './metro-map';

const map: MetroMap = {
  id: 'spec',
  title: 'How a test request travels',
  grid: { cols: 6, rows: 6, cell: 60 },
  lines: [
    { id: 'req', name: 'Request line', color: '#2f7bf6', route: ['web', 'api'] },
    { id: 'db', name: 'Data line', color: '#a27bff', route: ['api', { x: 4, y: 4 }, 'sql'] },
  ],
  stations: [
    { id: 'web', label: 'Browser', x: 0, y: 0, line: 'req', icon: 'education-laptop-front' },
    { id: 'api', label: 'API', x: 3, y: 0, line: 'req', icon: 'missing-1' },
    { id: 'sql', label: 'SQL Server', x: 4, y: 5, line: 'db' },
  ],
};

describe('MetroMapComponent', () => {
  let fixture: ComponentFixture<MetroMapComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MetroMapComponent],
      providers: [provideMetroIcons({ baseUrl: '/art/' })],
    }).compileComponents();
    fixture = TestBed.createComponent(MetroMapComponent);
    fixture.componentRef.setInput('map', map);
    await fixture.whenStable();
    element = fixture.nativeElement as HTMLElement;
  });

  it('gives the drawing a text alternative', () => {
    const stage = element.querySelector('[role="img"]');
    expect(stage?.getAttribute('aria-label')).toContain('How a test request travels');
    expect(stage?.getAttribute('aria-label')).toContain('Request line, Data line');
  });

  it('lists every line and its stops for screen readers', () => {
    const items = [...element.querySelectorAll('[aria-label="Stations by line"] li')].map(
      (li) => li.textContent?.trim(),
    );
    expect(items).toEqual(['Request line: Browser, API', 'Data line: API, SQL Server']);
  });

  it('draws one route per line and one tile per station', () => {
    expect(element.querySelectorAll('path.mm-route')).toHaveLength(2);
    expect(element.querySelectorAll('.mm-tile')).toHaveLength(3);
    expect(element.querySelector('path.mm-route')?.getAttribute('d')).toBe('M30,30 L210,30');
  });

  it('keeps a legend with every line name', () => {
    const legend = element.querySelector('sla-metro-legend')?.textContent ?? '';
    expect(legend).toContain('Request line');
    expect(legend).toContain('Data line');
  });

  it('marks interchange stations with a dot per line', () => {
    const api = [...element.querySelectorAll('.mm-label')].find((l) =>
      l.textContent?.includes('API'),
    );
    expect(api?.querySelectorAll('b')).toHaveLength(2);
  });

  it('shows the PNG rendered for each icon, line color and look', () => {
    const sources = [...element.querySelectorAll<HTMLImageElement>('.mm-pin img')].map((img) =>
      img.getAttribute('src'),
    );
    expect(sources).toEqual([
      '/art/education-laptop-front.2f7bf6.night.png',
      '/art/missing-1.2f7bf6.night.png',
    ]);
  });

  it('drops an icon that fails to load and keeps the station', async () => {
    const missing = element.querySelectorAll<HTMLImageElement>('.mm-pin img')[1];
    missing.dispatchEvent(new Event('error'));
    await fixture.whenStable();
    expect(element.querySelectorAll('.mm-pin img')).toHaveLength(1);
    expect(element.querySelectorAll('.mm-tile')).toHaveLength(3);
  });

  it('switches to the day PNGs in the day look', async () => {
    fixture.componentRef.setInput('theme', 'day');
    await fixture.whenStable();
    const first = element.querySelector('.mm-pin img')?.getAttribute('src');
    expect(first).toBe('/art/education-laptop-front.2f7bf6.day.png');
  });

  it('lets people pause and play the motion', async () => {
    const button = element.querySelector<HTMLButtonElement>('button');
    expect(button?.textContent?.trim()).toBe('Pause motion');
    button?.click();
    await fixture.whenStable();
    expect(button?.textContent?.trim()).toBe('Play motion');
  });

  it('starts paused when the system asks for reduced motion', async () => {
    const original = globalThis.matchMedia;
    globalThis.matchMedia = ((query: string) =>
      ({ matches: query.includes('reduce') }) as MediaQueryList) as typeof matchMedia;
    try {
      const reduced = TestBed.createComponent(MetroMapComponent);
      reduced.componentRef.setInput('map', map);
      await reduced.whenStable();
      const button = (reduced.nativeElement as HTMLElement).querySelector('button');
      expect(button?.textContent?.trim()).toBe('Play motion');
    } finally {
      globalThis.matchMedia = original;
    }
  });

  it('uses the night look unless told otherwise', async () => {
    expect(element.querySelector('.mm-stage')?.classList).toContain('mm-night');
    fixture.componentRef.setInput('theme', 'day');
    await fixture.whenStable();
    expect(element.querySelector('.mm-stage')?.classList).not.toContain('mm-night');
  });

  it('ends a blocked line at a block marker and says so for screen readers', async () => {
    fixture.componentRef.setInput('map', {
      ...map,
      lines: [
        ...map.lines,
        { id: 'atk', name: 'Attack line', color: '#e5484d', route: ['sql', { x: 3, y: 5 }, 'api'], blocked: true },
      ],
    });
    await fixture.whenStable();
    expect(element.querySelectorAll('.mm-block')).toHaveLength(1);
    const items = [...element.querySelectorAll('[aria-label="Stations by line"] li')].map(
      (li) => li.textContent?.trim(),
    );
    expect(items[2]).toBe('Attack line: SQL Server, stopped before API');
  });

  it('shows a station label on tap and hides it on a second tap', async () => {
    const pin = element.querySelectorAll<HTMLElement>('.mm-pin')[1];
    const label = element.querySelectorAll('.mm-label')[1];
    pin.click();
    await fixture.whenStable();
    expect(label.classList).toContain('is-shown');
    pin.click();
    await fixture.whenStable();
    expect(label.classList).not.toContain('is-shown');
  });
});
