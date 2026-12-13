/** The body classes SKY UX's theme service sets for the modern theme. */
const BASE = [
  'sky-theme-modern',
  'sky-theme-brand-base',
  'sky-theme-spacing-standard',
];

/**
 * Puts the popup in the SKY UX modern theme, light or dark to match the browser. The popup has no Angular,
 * so this does by hand what SkyThemeService does in the showcase app: the classes on the body pick the
 * theme, and the stylesheets copied from @skyux/theme do the rest.
 */
export function applySkyTheme(body: HTMLElement, dark: boolean): void {
  body.classList.add(...BASE);
  body.classList.toggle('sky-theme-mode-dark', dark);
  body.classList.toggle('sky-theme-mode-light', !dark);
}

/** Applies the theme now and again whenever the browser switches between light and dark. */
export function followColorScheme(body: HTMLElement, win: Window): void {
  const query = win.matchMedia('(prefers-color-scheme: dark)');
  applySkyTheme(body, query.matches);
  query.addEventListener('change', (event) =>
    applySkyTheme(body, event.matches),
  );
}
