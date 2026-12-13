import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ColorMode, ColorModeService } from '../../shell/color-mode';
import { IsoArt } from './iso-art';

describe('IsoArt', () => {
  const mode = signal<ColorMode>('light');

  beforeEach(async () => {
    mode.set('light');
    await TestBed.configureTestingModule({
      imports: [IsoArt],
      providers: [{ provide: ColorModeService, useValue: { mode } }],
    }).compileComponents();
  });

  it('is decoration only, hidden from screen readers', async () => {
    const fixture = TestBed.createComponent(IsoArt);
    fixture.componentRef.setInput('name', 'ssrf');
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.getAttribute('aria-hidden')).toBe('true');
    expect(host.querySelector('img')?.getAttribute('alt')).toBe('');
  });

  it('swaps to the night art in dark mode', async () => {
    const fixture = TestBed.createComponent(IsoArt);
    fixture.componentRef.setInput('name', 'ssrf');
    await fixture.whenStable();
    const img = (fixture.nativeElement as HTMLElement).querySelector('img');
    expect(img?.getAttribute('src')).toBe('page-art/security-50.ff6a3d.day.png');
    mode.set('dark');
    fixture.detectChanges();
    expect(img?.getAttribute('src')).toBe('page-art/security-50.ff6a3d.night.png');
  });
});
