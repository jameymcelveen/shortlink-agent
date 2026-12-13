#!/usr/bin/env node
// Renders the iso icons that pages use as plain art (the slides, the
// Security demos page) into small PNGs that are safe to commit. Each page
// lists its icons in a *.art.json file next to its code:
//
//   [{ "id": "security-50", "color": "#19c2a8" }, ...]
//
// Every icon is rendered once per look (day and night) in its color, with
// the same recolor rules as the metro map (libs/showcase/metro-map icon-art.ts).
// The Envato SVG files themselves never enter the repo.
//
// Usage: npm run icons:art
//   ISO_ICON_DIR  where the packs live (default ~/dev/assets/images/iso),
//                 laid out as <pack>/shadow/<pack>-NN.svg
//
// Needs Node 24 (it loads a .ts file directly, or Node 22 with
// --experimental-strip-types) and Playwright with Chromium. Playwright is
// not a dependency of this repo; run it where it is installed.

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  iconPngName,
  iconSourcePath,
  recolorIcon,
} from '../../libs/showcase/metro-map/src/lib/icon-art.ts';

const PX = 256;
const THEMES = ['night', 'day'];
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const source = process.env.ISO_ICON_DIR ?? join(homedir(), 'dev/assets/images/iso');
const target = join(root, 'apps/web/public/iso-art');

function findArtFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return entry.name === 'node_modules' ? [] : findArtFiles(path);
    }
    return entry.name.endsWith('.art.json') ? [path] : [];
  });
}

const wanted = new Map();
for (const file of findArtFiles(join(root, 'apps'))) {
  for (const { id, color } of JSON.parse(readFileSync(file, 'utf8'))) {
    wanted.set(`${id} ${color}`, { id, color });
  }
}

if (!existsSync(source)) {
  console.error(`No icon packs at ${source}. Set ISO_ICON_DIR to the folder that holds the packs.`);
  process.exit(1);
}

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: PX, height: PX } });
mkdirSync(target, { recursive: true });

const dataUrl = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

let missing = 0;
for (const { id, color } of wanted.values()) {
  const file = join(source, iconSourcePath(id));
  if (!existsSync(file)) {
    console.error(`miss  ${id}: ${file} not found`);
    missing++;
    continue;
  }
  const svg = readFileSync(file, 'utf8');
  for (const theme of THEMES) {
    await page.setContent(
      `<style>html,body{margin:0;background:transparent}</style>` +
        `<img id="i" width="${PX}" height="${PX}" src="${dataUrl(recolorIcon(svg, color, theme))}">`,
    );
    await page.waitForFunction(() => document.getElementById('i').complete);
    const png = await page.locator('#i').screenshot({ omitBackground: true });
    writeFileSync(join(target, iconPngName(id, color, theme)), png);
    console.log(`png   ${iconPngName(id, color, theme)}`);
  }
}
await browser.close();
console.log(`\n${wanted.size - missing} of ${wanted.size} icons rendered to ${target}`);
process.exit(missing ? 1 : 0);
