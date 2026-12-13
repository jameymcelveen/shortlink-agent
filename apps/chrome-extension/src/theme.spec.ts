import { describe, expect, it } from 'vitest';
import { applySkyTheme } from './theme.js';

describe('applySkyTheme', () => {
  it('puts the popup in the SKY UX modern theme', () => {
    const body = document.createElement('body');
    applySkyTheme(body, false);
    expect([...body.classList]).toEqual([
      'sky-theme-modern',
      'sky-theme-brand-base',
      'sky-theme-spacing-standard',
      'sky-theme-mode-light',
    ]);
  });

  it('switches between light and dark without stacking classes', () => {
    const body = document.createElement('body');
    applySkyTheme(body, true);
    expect(body.classList.contains('sky-theme-mode-dark')).toBe(true);
    applySkyTheme(body, false);
    expect(body.classList.contains('sky-theme-mode-dark')).toBe(false);
    expect(body.classList.contains('sky-theme-mode-light')).toBe(true);
    expect(body.classList.length).toBe(4);
  });
});
