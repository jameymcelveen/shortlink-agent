import { TestBed } from '@angular/core/testing';
import { SkyThemeService } from '@skyux/theme';
import { ColorModeService } from './color-mode';

describe('ColorModeService', () => {
  function create(saved: string | null) {
    localStorage.clear();
    if (saved) {
      localStorage.setItem('sla-color-mode', saved);
    }
    const setThemeMode = vi.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: SkyThemeService, useValue: { setThemeMode } }],
    });
    return { service: TestBed.inject(ColorModeService), setThemeMode };
  }

  it('uses the saved choice', () => {
    const { service, setThemeMode } = create('dark');
    expect(service.mode()).toBe('dark');
    expect(setThemeMode.mock.calls[0][0].name).toBe('dark');
  });

  it('remembers a new choice', () => {
    const { service, setThemeMode } = create('light');
    service.set('dark');
    expect(localStorage.getItem('sla-color-mode')).toBe('dark');
    expect(setThemeMode.mock.lastCall?.[0].name).toBe('dark');
  });
});
