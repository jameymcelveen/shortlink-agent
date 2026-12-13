// Copies the files Chrome loads as they are (manifest, popup page, styles, icons) next to the compiled scripts,
// plus the SKY UX theme stylesheets from @skyux/theme, the same two files the showcase app loads.
import { cpSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const project = new URL('../', import.meta.url);
const out = fileURLToPath(
  new URL('../../../dist/apps/chrome-extension/', import.meta.url),
);

for (const file of ['manifest.json', 'popup.html', 'popup.css']) {
  cpSync(fileURLToPath(new URL(`src/${file}`, project)), `${out}${file}`);
}
cpSync(fileURLToPath(new URL('public/', project)), out, { recursive: true });

const theme = new URL('../../../node_modules/@skyux/theme/css/', import.meta.url);
for (const [from, to] of [
  ['sky.css', 'sky.css'],
  ['themes/modern/styles.css', 'modern.css'],
]) {
  cpSync(fileURLToPath(new URL(from, theme)), `${out}skyux/${to}`);
}
