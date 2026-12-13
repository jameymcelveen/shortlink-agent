// Copies the files Chrome loads as they are (manifest, popup page, styles, icons) next to the compiled scripts.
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
