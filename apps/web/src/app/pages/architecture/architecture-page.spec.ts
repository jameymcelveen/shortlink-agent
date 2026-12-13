import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { validateMap } from '@shortlink-agent/metro-map';
import { ColorMode, ColorModeService } from '../../shell/color-mode';
import { ARCHITECTURE_MAP, ArchitecturePage } from './architecture-page';

describe('Architecture page', () => {
  const mode = signal<ColorMode>('dark');

  beforeEach(async () => {
    mode.set('dark');
    await TestBed.configureTestingModule({
      imports: [ArchitecturePage],
      providers: [
        { provide: ColorModeService, useValue: { mode } },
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

  it('follows the app color mode: night when dark, day when light', async () => {
    const fixture = TestBed.createComponent(ArchitecturePage);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const stage = () => element.querySelector('.mm-stage');
    expect(stage()?.classList).toContain('mm-night');
    expect(element.textContent).not.toContain('Show day look');
    mode.set('light');
    await fixture.whenStable();
    expect(stage()?.classList).not.toContain('mm-night');
  });
});
