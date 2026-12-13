import { TestBed } from '@angular/core/testing';
import { MetroIconRegistry, validateMap } from '@shortlink-agent/metro-map';
import { ARCHITECTURE_MAP, ArchitecturePage } from './architecture-page';

describe('Architecture page', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ArchitecturePage],
      providers: [
        {
          provide: MetroIconRegistry,
          useValue: {
            anchor: () => ({ cx: 0.5, cy: 0.68, bbox: { l: 0, r: 1, t: 0, b: 1 } }),
            load: () => Promise.resolve(null),
          },
        },
      ],
    }).compileComponents();
  });

  it('ships a map file with no mistakes', () => {
    expect(validateMap(ARCHITECTURE_MAP)).toEqual([]);
  });

  it('shows the map with every station even when icons are missing', async () => {
    const fixture = TestBed.createComponent(ArchitecturePage);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const labels = [...element.querySelectorAll('.mm-label')].map((l) => l.textContent?.trim());
    expect(labels).toHaveLength(ARCHITECTURE_MAP.stations.length);
    expect(labels).toContain('SSRF guard');
    expect(element.querySelector('[role="img"]')?.getAttribute('aria-label')).toContain(
      'How a short link travels',
    );
  });

  it('switches between the night and day looks', async () => {
    const fixture = TestBed.createComponent(ArchitecturePage);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const toggle = [...element.querySelectorAll<HTMLButtonElement>('button')].find((b) =>
      b.textContent?.includes('look'),
    );
    expect(toggle?.textContent?.trim()).toBe('Show day look');
    toggle?.click();
    await fixture.whenStable();
    expect(element.querySelector('.mm-stage')?.classList).not.toContain('mm-night');
  });
});
