import { iconPngName, iconSourcePath, iconSourcePaths, mixHex, recolorIcon } from './icon-art';
import { iconBox } from './icons';

describe('iconSourcePath', () => {
  it('finds the pack folder from the icon id', () => {
    expect(iconSourcePath('security-46')).toBe('security/shadow/security-46.svg');
    expect(iconSourcePath('education-laptop-front')).toBe(
      'education/shadow/education-laptop-front.svg',
    );
  });

  it('refuses ids that could leave the icon folder', () => {
    expect(() => iconSourcePath('../secret')).toThrow();
    expect(() => iconSourcePath('a/b')).toThrow();
  });
});

describe('iconSourcePaths', () => {
  it('tries shadow then flat for a one-word pack first', () => {
    expect(iconSourcePaths('ml-ab-test').slice(0, 2)).toEqual([
      'ml/shadow/ml-ab-test.svg',
      'ml/flat/ml-ab-test.svg',
    ]);
  });

  it('finds scene packs whose names have hyphens', () => {
    expect(iconSourcePaths('career-development-scene-signpost')).toContain(
      'career-development-scene/flat/career-development-scene-signpost.svg',
    );
  });

  it('rejects ids that could leave the icon folder', () => {
    expect(() => iconSourcePaths('../secret')).toThrow();
  });
});

describe('iconPngName', () => {
  it('names one rendered icon by id, line color and look', () => {
    expect(iconPngName('security-46', '#2F7BF6', 'night')).toBe('security-46.2f7bf6.night.png');
  });

  it('refuses a bad id or color', () => {
    expect(() => iconPngName('../x', '#2f7bf6', 'day')).toThrow();
    expect(() => iconPngName('security-46', 'blue', 'day')).toThrow();
  });
});

describe('recolorIcon', () => {
  it('swaps the yellow highlight for the line color', () => {
    const svg = '<path fill="#F6D84C"/><path fill="#dae0e5"/>';
    expect(recolorIcon(svg, '#2f7bf6', 'day')).toBe(
      '<path fill="#2f7bf6"/><path fill="#dae0e5"/>',
    );
  });

  it('tints the lightest grey when the icon has no yellow', () => {
    const svg = '<path fill="#dae0e5"/>';
    expect(recolorIcon(svg, '#000000', 'day')).toBe(
      `<path fill="${mixHex('#000000', '#ffffff', 0.5)}"/>`,
    );
  });

  it('remaps greys to night colors in the night look', () => {
    const svg = '<path fill="#f6d84c"/><path fill="#fff"/><path fill="#373a3a"/>';
    expect(recolorIcon(svg, '#ff6a3d', 'night')).toBe(
      '<path fill="#ff6a3d"/><path fill="#22344a"/><path fill="#bfe0ff"/>',
    );
  });
});

describe('mixHex', () => {
  it('blends two colors', () => {
    expect(mixHex('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(mixHex('#ff0000', '#0000ff', 0)).toBe('#ff0000');
  });
});

describe('iconBox', () => {
  it('turns an anchor bbox into a screen rectangle around the marker', () => {
    const box = iconBox(100, 200, 50, {
      cx: 0.5,
      cy: 0.6,
      bbox: { l: 0, r: 1, t: 0.1, b: 0.9 },
    });
    expect(box).toEqual({ l: 75, r: 125, t: 175, b: 215 });
  });
});
