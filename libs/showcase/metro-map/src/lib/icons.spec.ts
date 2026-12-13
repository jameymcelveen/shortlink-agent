import { iconPath, iconBox, mixHex, recolorIcon } from './icons';

describe('iconPath', () => {
  it('finds the pack folder from the icon id', () => {
    expect(iconPath('security-46')).toBe('security/shadow/security-46.svg');
    expect(iconPath('education-laptop-front')).toBe(
      'education/shadow/education-laptop-front.svg',
    );
  });

  it('refuses ids that could leave the icon folder', () => {
    expect(() => iconPath('../secret')).toThrow();
    expect(() => iconPath('a/b')).toThrow();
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
